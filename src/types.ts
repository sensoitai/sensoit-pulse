// All 143 device types across 10 categories
export const DEVICE_CATEGORIES = [
  'manufacturing',
  'energy',
  'agriculture',
  'healthcare',
  'smart_building',
  'environmental',
  'water',
  'logistics',
  'solar',
  'ev',
] as const;

export type DeviceCategory = (typeof DEVICE_CATEGORIES)[number];

// Manufacturing (20 devices)
export const MANUFACTURING_DEVICES = [
  'vibration_sensor',
  'motor_current',
  'spindle_speed',
  'cnc_tool_wear',
  'conveyor_belt_speed',
  'hydraulic_pressure',
  'pneumatic_pressure',
  'welding_current',
  'robot_arm_torque',
  'press_force',
  'lathe_rpm',
  'injection_mold_temp',
  'furnace_temperature',
  'quality_vision_sensor',
  'acoustic_emission',
  'machine_cycle_time',
  'coolant_flow',
  'gearbox_vibration',
  'compressor_discharge_pressure',
  'fan_motor_current',
] as const;

// Energy (15 devices)
export const ENERGY_DEVICES = [
  'power_meter',
  'grid_frequency',
  'battery_soc',
  'transformer_temp',
  'reactive_power',
  'power_factor_sensor',
  'harmonic_distortion_meter',
  'substation_voltage',
  'load_balancer_sensor',
  'diesel_generator_rpm',
  'energy_logger',
  'voltage_regulator',
  'current_transformer',
  'smart_relay',
  'capacitor_bank_sensor',
] as const;

// Agriculture (12 devices)
export const AGRICULTURE_DEVICES = [
  'soil_moisture',
  'soil_ph',
  'greenhouse_co2',
  'leaf_wetness',
  'soil_ec',
  'irrigation_flow',
  'nutrient_sensor',
  'grow_light_intensity',
  'crop_weight_sensor',
  'weather_station_agri',
  'frost_sensor',
  'evapotranspiration_sensor',
] as const;

// Healthcare (12 devices)
export const HEALTHCARE_DEVICES = [
  'heart_rate',
  'blood_oxygen',
  'infusion_rate',
  'ventilator_pressure',
  'ecg_sensor',
  'patient_temp',
  'blood_pressure_sensor',
  'respiratory_rate',
  'glucose_monitor',
  'syringe_pump_flow',
  'incubator_temp',
  'pulse_oximeter',
] as const;

// Smart Building (15 devices)
export const SMART_BUILDING_DEVICES = [
  'room_temperature',
  'occupancy',
  'hvac_power',
  'co2_indoor',
  'lighting_lux',
  'electricity_consumption',
  'water_usage_building',
  'elevator_motor_current',
  'fire_alarm_sensor',
  'access_control_sensor',
  'parking_sensor',
  'window_blind_actuator',
  'leak_detection_sensor',
  'generator_building',
  'ups_sensor_building',
] as const;

// Environmental (12 devices)
export const ENVIRONMENTAL_DEVICES = [
  'air_quality_pm25',
  'uv_index',
  'noise_level',
  'air_quality_co2',
  'air_quality_no2',
  'air_quality_voc',
  'radiation_sensor',
  'pollen_sensor',
  'visibility_sensor',
  'barometric_pressure',
  'wind_speed_env',
  'precipitation_sensor',
] as const;

// Water (12 devices)
export const WATER_DEVICES = [
  'water_flow',
  'water_ph',
  'chlorine_level',
  'turbidity_sensor',
  'dissolved_oxygen',
  'conductivity_sensor',
  'water_temperature',
  'pressure_water_pipe',
  'tank_level_sensor',
  'water_hardness',
  'nitrate_sensor',
  'leak_acoustic_sensor',
] as const;

// Logistics (12 devices)
export const LOGISTICS_DEVICES = [
  'package_weight',
  'fuel_level',
  'cold_chain_temp',
  'gps_tracker',
  'vehicle_speed',
  'door_open_sensor',
  'shock_impact_sensor',
  'tilt_sensor',
  'humidity_cargo',
  'tire_pressure_sensor',
  'engine_diagnostics_obd',
  'rfid_tag_reader',
] as const;

// Solar (15 devices)
export const SOLAR_DEVICES = [
  'pv_power_output',
  'inverter_efficiency',
  'mppt_voltage',
  'solar_irradiance',
  'panel_temperature',
  'string_current',
  'dc_bus_voltage',
  'grid_tie_frequency',
  'battery_bank_soc',
  'charge_controller_temp',
  'inverter_ac_output',
  'panel_soiling_sensor',
  'shadow_detection_sensor',
  'combiner_box_current',
  'tracker_angle_sensor',
] as const;

// EV (18 devices)
export const EV_DEVICES = [
  'ev_battery_soc',
  'charger_power',
  'ev_motor_rpm',
  'cell_voltage_array',
  'battery_pack_temp',
  'charging_current',
  'regenerative_brake_sensor',
  'ev_motor_temp',
  'onboard_charger_ac_input',
  'dc_fast_charger_power',
  'battery_bms_sensor',
  'ev_range_estimator',
  'torque_sensor_ev',
  'coolant_temp_ev',
  'contactor_state',
  'insulation_resistance_sensor',
  'ev_cabin_temp',
  'charging_session_energy',
] as const;

// All device types combined
export const DEVICE_TYPES = [
  ...MANUFACTURING_DEVICES,
  ...ENERGY_DEVICES,
  ...AGRICULTURE_DEVICES,
  ...HEALTHCARE_DEVICES,
  ...SMART_BUILDING_DEVICES,
  ...ENVIRONMENTAL_DEVICES,
  ...WATER_DEVICES,
  ...LOGISTICS_DEVICES,
  ...SOLAR_DEVICES,
  ...EV_DEVICES,
] as const;

export type DeviceType = (typeof DEVICE_TYPES)[number];

export type FeatureVersion = 'v1' | 'v2' | 'v3' | 'v4';

export interface Reading {
  timestamp: number;
  value: number;
  unit?: string;
  metadata?: Record<string, unknown>;
}

export interface AnalyzeRequest {
  deviceType: DeviceType;
  readings: Reading[];
  options?: {
    featureVersion?: FeatureVersion;
    windowSize?: number;
    includeRawFeatures?: boolean;
  };
}

export interface AnalyzeResult {
  deviceType: DeviceType;
  features: Record<string, number>;
  anomalyScore: number;
  isAnomaly: boolean;
  healthScore: number;
  predictions?: {
    trend: 'increasing' | 'decreasing' | 'stable';
    nextValue: number;
    confidence: number;
  };
  alerts: Alert[];
  metadata: {
    windowSize: number;
    featureVersion: FeatureVersion;
    processingTimeMs: number;
  };
}

export interface Alert {
  level: 'info' | 'warning' | 'critical';
  message: string;
  threshold?: {
    expected: number;
    actual: number;
  };
}

export interface PredictRequest {
  deviceType: DeviceType;
  readings: Reading[];
  horizon: number;
  confidence?: number;
}

export interface PredictResult {
  predictions: {
    timestamp: number;
    value: number;
    lower: number;
    upper: number;
  }[];
  model: string;
  confidence: number;
}

export interface AnomalyRequest {
  deviceType: DeviceType;
  readings: Reading[];
  sensitivity?: 'low' | 'medium' | 'high';
  method?: 'isolation_forest' | 'autoencoder' | 'statistical';
}

export interface AnomalyResult {
  isAnomaly: boolean;
  score: number;
  threshold: number;
  method: string;
  anomalies: {
    timestamp: number;
    value: number;
    score: number;
    reason: string;
  }[];
}

export interface HealthScoreRequest {
  deviceType: DeviceType;
  readings: Reading[];
  baselineReadings?: Reading[];
}

export interface HealthScoreResult {
  score: number;
  status: 'healthy' | 'warning' | 'critical';
  factors: {
    name: string;
    contribution: number;
    status: 'good' | 'warning' | 'bad';
  }[];
  recommendations: string[];
}

export interface StreamOptions {
  instanceId?: string;
  windowSize?: number;
  featureVersion?: FeatureVersion;
}

export interface StreamEvent {
  type: 'analysis' | 'alert' | 'error' | 'connected' | 'disconnected';
  data: AnalyzeResult | Alert | Error | null;
  timestamp: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  requestId: string;
  usage?: {
    readings: number;
    features: number;
  };
}
