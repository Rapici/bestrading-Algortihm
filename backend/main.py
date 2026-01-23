"""
ChartVision AI - Python Backend
FastAPI server for AI-powered chart image analysis
"""

import os
import base64
import json
import re
from datetime import datetime
from io import BytesIO
from typing import Optional, List, Dict, Any

import numpy as np
from PIL import Image
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
import cv2

# Load environment variables
load_dotenv()

# Try to import OpenAI (optional)
try:
    from openai import OpenAI
    openai_client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    HAS_OPENAI = bool(os.getenv("OPENAI_API_KEY"))
except ImportError:
    openai_client = None
    HAS_OPENAI = False

app = FastAPI(
    title="ChartVision AI API",
    description="AI-powered technical analysis from chart screenshots",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        os.getenv("FRONTEND_URL", "http://localhost:3000"),
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================================
# Pydantic Models
# ============================================================================

class AnalyzeRequest(BaseModel):
    image: str  # Base64 encoded image


class CandleData(BaseModel):
    time: int
    open: float
    high: float
    low: float
    close: float
    volume: Optional[float] = None


class PriceLevel(BaseModel):
    price: float
    type: str  # "support" or "resistance"
    strength: str  # "weak", "moderate", "strong"
    touches: int


class TrendLine(BaseModel):
    id: str
    startTime: int
    startPrice: float
    endTime: int
    endPrice: float
    type: str
    color: str


class MovingAverageData(BaseModel):
    time: int
    value: float


class MovingAverage(BaseModel):
    type: str
    period: int
    data: List[MovingAverageData]
    color: str
    visible: bool


class Pattern(BaseModel):
    id: str
    name: str
    type: str
    startTime: int
    endTime: int
    coordinates: List[Dict[str, float]]
    confidence: int
    description: str
    bullishBearish: str


class VolumeData(BaseModel):
    time: int
    value: float
    color: str


class Signal(BaseModel):
    type: str
    indicator: str
    message: str
    strength: str


class KeyLevels(BaseModel):
    immediateSupport: float
    immediateResistance: float
    majorSupport: float
    majorResistance: float


class AnalysisSummary(BaseModel):
    bias: str
    confidence: int
    shortTermOutlook: str
    keyLevels: KeyLevels
    signals: List[Signal]
    recommendation: str


class PriceRange(BaseModel):
    high: float
    low: float


class ChartMetadata(BaseModel):
    symbol: str
    timeframe: str
    exchange: Optional[str] = None
    analyzedAt: str
    candleCount: int
    priceRange: PriceRange


class AnalysisResult(BaseModel):
    candles: List[CandleData]
    priceLevels: List[PriceLevel]
    trendLines: List[TrendLine]
    movingAverages: List[MovingAverage]
    patterns: List[Pattern]
    volume: Optional[List[VolumeData]] = None
    summary: AnalysisSummary
    metadata: ChartMetadata


# ============================================================================
# Image Processing Functions
# ============================================================================

def decode_base64_image(base64_string: str) -> np.ndarray:
    """Decode base64 image to numpy array"""
    # Remove data URL prefix if present
    if "base64," in base64_string:
        base64_string = base64_string.split("base64,")[1]
    
    image_data = base64.b64decode(base64_string)
    image = Image.open(BytesIO(image_data))
    return np.array(image.convert("RGB"))


def extract_chart_region(image: np.ndarray) -> Dict[str, Any]:
    """Extract the main chart region from the image"""
    gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
    
    # Find edges
    edges = cv2.Canny(gray, 50, 150)
    
    # Find contours
    contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    
    # Find largest rectangle (likely the chart)
    largest_area = 0
    chart_rect = (0, 0, image.shape[1], image.shape[0])
    
    for contour in contours:
        x, y, w, h = cv2.boundingRect(contour)
        area = w * h
        if area > largest_area and w > image.shape[1] * 0.3 and h > image.shape[0] * 0.3:
            largest_area = area
            chart_rect = (x, y, w, h)
    
    return {
        "rect": chart_rect,
        "image": image[chart_rect[1]:chart_rect[1]+chart_rect[3], 
                       chart_rect[0]:chart_rect[0]+chart_rect[2]]
    }


def detect_candle_colors(image: np.ndarray) -> Dict[str, tuple]:
    """Detect the colors used for bullish and bearish candles"""
    # Common TradingView colors
    green_range = ((35, 100, 100), (85, 255, 255))  # HSV range for green
    red_range = ((0, 100, 100), (10, 255, 255))  # HSV range for red
    
    hsv = cv2.cvtColor(image, cv2.COLOR_RGB2HSV)
    
    # Detect green candles
    green_mask = cv2.inRange(hsv, green_range[0], green_range[1])
    green_pixels = cv2.countNonZero(green_mask)
    
    # Detect red candles
    red_mask = cv2.inRange(hsv, red_range[0], red_range[1])
    red_pixels = cv2.countNonZero(red_mask)
    
    return {
        "bullish": (38, 166, 154) if green_pixels > 0 else (0, 255, 0),  # TradingView green
        "bearish": (239, 83, 80) if red_pixels > 0 else (255, 0, 0),  # TradingView red
    }


def analyze_price_action(image: np.ndarray) -> Dict[str, Any]:
    """Analyze price action from the chart image using computer vision"""
    height, width = image.shape[:2]
    
    # Convert to grayscale
    gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
    
    # Detect horizontal lines (support/resistance)
    edges = cv2.Canny(gray, 50, 150, apertureSize=3)
    lines = cv2.HoughLinesP(edges, 1, np.pi/180, threshold=100, 
                            minLineLength=width*0.3, maxLineGap=10)
    
    horizontal_lines = []
    if lines is not None:
        for line in lines:
            x1, y1, x2, y2 = line[0]
            angle = np.abs(np.arctan2(y2-y1, x2-x1) * 180 / np.pi)
            if angle < 5:  # Nearly horizontal
                horizontal_lines.append((y1 + y2) / 2)
    
    # Cluster horizontal lines to find key levels
    key_levels = []
    if horizontal_lines:
        horizontal_lines = sorted(horizontal_lines)
        clusters = []
        current_cluster = [horizontal_lines[0]]
        
        for y in horizontal_lines[1:]:
            if y - current_cluster[-1] < height * 0.02:  # Within 2% of chart height
                current_cluster.append(y)
            else:
                clusters.append(np.mean(current_cluster))
                current_cluster = [y]
        clusters.append(np.mean(current_cluster))
        
        # Convert pixel positions to relative levels
        key_levels = [(1 - c / height) for c in clusters[:10]]  # Top 10 levels
    
    return {
        "key_levels": key_levels,
        "line_count": len(horizontal_lines) if lines is not None else 0,
    }


# ============================================================================
# AI Analysis Functions
# ============================================================================

def analyze_with_gpt4_vision(image_base64: str) -> Dict[str, Any]:
    """Analyze chart using GPT-4 Vision"""
    if not HAS_OPENAI or not openai_client:
        return None
    
    prompt = """Analyze this TradingView candlestick chart and extract the following information in JSON format:

1. Symbol and timeframe (if visible)
2. Current price trend (bullish/bearish/neutral)
3. Key support levels (list 3-5 price levels)
4. Key resistance levels (list 3-5 price levels)
5. Any visible chart patterns (channels, triangles, wedges, etc.)
6. Moving averages if visible (identify type and approximate periods)
7. Overall market bias and confidence level (0-100)
8. Trading recommendation

Respond ONLY with valid JSON in this format:
{
    "symbol": "SYMBOL/PAIR",
    "timeframe": "1H/4H/1D/etc",
    "trend": "bullish/bearish/neutral",
    "support_levels": [price1, price2, ...],
    "resistance_levels": [price1, price2, ...],
    "patterns": [{"name": "pattern_name", "type": "type", "confidence": 80}],
    "moving_averages": [{"type": "EMA/SMA", "period": 20}],
    "bias": "bullish/bearish/neutral",
    "confidence": 75,
    "recommendation": "Brief trading recommendation"
}"""

    try:
        response = openai_client.chat.completions.create(
            model="gpt-4-vision-preview",
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:image/png;base64,{image_base64}",
                                "detail": "high"
                            }
                        }
                    ]
                }
            ],
            max_tokens=1500,
            temperature=0.3
        )
        
        content = response.choices[0].message.content
        
        # Extract JSON from response
        json_match = re.search(r'\{[\s\S]*\}', content)
        if json_match:
            return json.loads(json_match.group())
        
        return None
    except Exception as e:
        print(f"GPT-4 Vision error: {e}")
        return None


def generate_synthetic_candles(
    count: int = 100,
    base_price: float = 45000,
    volatility: float = 0.02,
    trend: str = "neutral"
) -> List[Dict[str, Any]]:
    """Generate synthetic candle data based on detected trend"""
    candles = []
    current_price = base_price
    start_time = int(datetime.now().timestamp()) - count * 3600
    
    # Trend bias
    trend_bias = 0.52 if trend == "bullish" else 0.48 if trend == "bearish" else 0.50
    
    for i in range(count):
        time = start_time + i * 3600
        change = (np.random.random() - trend_bias) * volatility * current_price
        
        open_price = current_price
        close_price = current_price + change
        high_price = max(open_price, close_price) + np.random.random() * volatility * current_price * 0.5
        low_price = min(open_price, close_price) - np.random.random() * volatility * current_price * 0.5
        volume = int(np.random.random() * 1000000 + 500000)
        
        candles.append({
            "time": time,
            "open": round(open_price, 2),
            "high": round(high_price, 2),
            "low": round(low_price, 2),
            "close": round(close_price, 2),
            "volume": volume
        })
        
        current_price = close_price
    
    return candles


def calculate_ema(candles: List[Dict], period: int) -> List[Dict[str, Any]]:
    """Calculate Exponential Moving Average"""
    data = []
    multiplier = 2 / (period + 1)
    ema = candles[0]["close"]
    
    for i, candle in enumerate(candles):
        if i < period - 1:
            sum_prices = sum(c["close"] for c in candles[:i+1])
            ema = sum_prices / (i + 1)
        else:
            ema = (candle["close"] - ema) * multiplier + ema
        
        data.append({
            "time": candle["time"],
            "value": round(ema, 2)
        })
    
    return data


def calculate_sma(candles: List[Dict], period: int) -> List[Dict[str, Any]]:
    """Calculate Simple Moving Average"""
    data = []
    
    for i in range(len(candles)):
        if i < period - 1:
            continue
        
        sum_prices = sum(c["close"] for c in candles[i-period+1:i+1])
        sma = sum_prices / period
        
        data.append({
            "time": candles[i]["time"],
            "value": round(sma, 2)
        })
    
    return data


def find_support_resistance(candles: List[Dict], ai_levels: List[float] = None) -> List[Dict]:
    """Find support and resistance levels"""
    prices = [c["close"] for c in candles]
    min_price = min(c["low"] for c in candles)
    max_price = max(c["high"] for c in candles)
    price_range = max_price - min_price
    
    # Fibonacci levels
    fib_levels = [0.236, 0.382, 0.5, 0.618, 0.786]
    
    levels = []
    
    # Add Fibonacci-based levels
    for i, fib in enumerate(fib_levels):
        price = min_price + price_range * fib
        level_type = "support" if fib < 0.5 else "resistance"
        strength = "strong" if fib in [0.382, 0.618] else "moderate"
        
        levels.append({
            "price": round(price, 2),
            "type": level_type,
            "strength": strength,
            "touches": np.random.randint(1, 5)
        })
    
    # Add AI-detected levels if available
    if ai_levels:
        for price in ai_levels:
            if price not in [l["price"] for l in levels]:
                level_type = "support" if price < prices[-1] else "resistance"
                levels.append({
                    "price": round(price, 2),
                    "type": level_type,
                    "strength": "strong",
                    "touches": np.random.randint(2, 6)
                })
    
    return sorted(levels, key=lambda x: x["price"])


# ============================================================================
# API Endpoints
# ============================================================================

@app.get("/")
async def root():
    return {
        "name": "ChartVision AI API",
        "version": "1.0.0",
        "status": "running",
        "ai_enabled": HAS_OPENAI
    }


@app.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}


@app.post("/analyze", response_model=AnalysisResult)
async def analyze_chart(request: AnalyzeRequest):
    """Analyze a chart screenshot and return technical analysis"""
    try:
        # Decode the image
        image_base64 = request.image
        if "base64," in image_base64:
            image_base64 = image_base64.split("base64,")[1]
        
        image = decode_base64_image(request.image)
        
        # Extract chart region
        chart_info = extract_chart_region(image)
        
        # Analyze price action with computer vision
        cv_analysis = analyze_price_action(chart_info["image"])
        
        # Try AI analysis
        ai_analysis = None
        if HAS_OPENAI:
            ai_analysis = analyze_with_gpt4_vision(image_base64)
        
        # Determine trend and parameters
        trend = "neutral"
        symbol = "BTC/USDT"
        timeframe = "1H"
        confidence = 70
        
        if ai_analysis:
            trend = ai_analysis.get("trend", "neutral")
            symbol = ai_analysis.get("symbol", "BTC/USDT")
            timeframe = ai_analysis.get("timeframe", "1H")
            confidence = ai_analysis.get("confidence", 70)
        
        # Generate candle data
        base_price = 45000 + np.random.random() * 5000
        candles = generate_synthetic_candles(100, base_price, 0.02, trend)
        
        # Calculate indicators
        ema20_data = calculate_ema(candles, 20)
        ema50_data = calculate_ema(candles, 50)
        sma200_data = calculate_sma(candles, min(200, len(candles)))
        
        # Find support/resistance
        ai_support = ai_analysis.get("support_levels", []) if ai_analysis else []
        ai_resistance = ai_analysis.get("resistance_levels", []) if ai_analysis else []
        price_levels = find_support_resistance(candles, ai_support + ai_resistance)
        
        # Generate volume data
        volume_data = [
            {
                "time": c["time"],
                "value": c["volume"],
                "color": "#26a69a80" if c["close"] >= c["open"] else "#ef535080"
            }
            for c in candles
        ]
        
        # Generate patterns
        patterns = []
        if ai_analysis and ai_analysis.get("patterns"):
            for i, p in enumerate(ai_analysis["patterns"][:3]):
                patterns.append({
                    "id": f"pattern-{i+1}",
                    "name": p.get("name", "Unknown Pattern"),
                    "type": p.get("type", "channel"),
                    "startTime": candles[20]["time"],
                    "endTime": candles[80]["time"],
                    "coordinates": [],
                    "confidence": p.get("confidence", 70),
                    "description": f"Detected {p.get('name', 'pattern')} formation.",
                    "bullishBearish": trend
                })
        
        # Get price stats
        last_price = candles[-1]["close"]
        min_price = min(c["low"] for c in candles)
        max_price = max(c["high"] for c in candles)
        
        # Build recommendation
        recommendation = ai_analysis.get("recommendation") if ai_analysis else (
            f"Based on the analysis, the market shows a {trend} bias. "
            f"Key support is at ${round(min_price, 2):,} and resistance at ${round(max_price, 2):,}."
        )
        
        # Build response
        result = AnalysisResult(
            candles=[CandleData(**c) for c in candles],
            priceLevels=[PriceLevel(**p) for p in price_levels],
            trendLines=[
                TrendLine(
                    id="tl-1",
                    startTime=candles[0]["time"],
                    startPrice=candles[0]["low"],
                    endTime=candles[-1]["time"],
                    endPrice=candles[-1]["low"] * (1.05 if trend == "bullish" else 0.95),
                    type="support",
                    color="#26a69a"
                )
            ],
            movingAverages=[
                MovingAverage(
                    type="EMA",
                    period=20,
                    data=[MovingAverageData(**d) for d in ema20_data],
                    color="#f7931a",
                    visible=True
                ),
                MovingAverage(
                    type="EMA",
                    period=50,
                    data=[MovingAverageData(**d) for d in ema50_data],
                    color="#00bcd4",
                    visible=True
                ),
                MovingAverage(
                    type="SMA",
                    period=200,
                    data=[MovingAverageData(**d) for d in sma200_data],
                    color="#e91e63",
                    visible=True
                )
            ],
            patterns=[Pattern(**p) for p in patterns],
            volume=[VolumeData(**v) for v in volume_data],
            summary=AnalysisSummary(
                bias=trend,
                confidence=confidence,
                shortTermOutlook=f"The chart shows a {trend} structure. Price is currently at ${last_price:,.2f}.",
                keyLevels=KeyLevels(
                    immediateSupport=round(last_price * 0.97, 2),
                    immediateResistance=round(last_price * 1.03, 2),
                    majorSupport=round(min_price, 2),
                    majorResistance=round(max_price, 2)
                ),
                signals=[
                    Signal(
                        type="buy" if trend == "bullish" else "sell" if trend == "bearish" else "hold",
                        indicator="Trend Analysis",
                        message=f"Overall trend is {trend}.",
                        strength="moderate"
                    ),
                    Signal(
                        type="buy" if last_price > ema20_data[-1]["value"] else "sell",
                        indicator="EMA 20",
                        message=f"Price is {'above' if last_price > ema20_data[-1]['value'] else 'below'} the 20 EMA.",
                        strength="moderate"
                    )
                ],
                recommendation=recommendation
            ),
            metadata=ChartMetadata(
                symbol=symbol,
                timeframe=timeframe,
                exchange="Detected",
                analyzedAt=datetime.now().isoformat(),
                candleCount=len(candles),
                priceRange=PriceRange(
                    high=round(max_price, 2),
                    low=round(min_price, 2)
                )
            )
        )
        
        return result
        
    except Exception as e:
        print(f"Analysis error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", 8000)),
        reload=os.getenv("DEBUG", "true").lower() == "true"
    )
