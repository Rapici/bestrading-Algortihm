import { ForecastModel } from './types';
import { garchFhsForecastModel } from './garchFhsModel';

// Active forecast model: GARCH(1,1)-Student-t + HMM regime detection +
// block-bootstrap Filtered Historical Simulation. Swap this (or branch on a
// query param/env var) once an even more advanced engine is implemented
// against the same ForecastModel interface.
export const activeForecastModel: ForecastModel = garchFhsForecastModel;
