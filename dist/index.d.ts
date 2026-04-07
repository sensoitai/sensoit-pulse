import { EventEmitter } from 'events';

declare const DEVICE_CATEGORIES: readonly ["manufacturing", "energy", "agriculture", "healthcare", "smart_building", "environmental", "water", "logistics", "solar", "ev"];
type DeviceCategory = (typeof DEVICE_CATEGORIES)[number];
declare const DEVICE_TYPES: readonly ["vibration_sensor", "motor_current", "spindle_speed", "cnc_tool_wear", "conveyor_belt_speed", "hydraulic_pressure", "pneumatic_pressure", "welding_current", "robot_arm_torque", "press_force", "lathe_rpm", "injection_mold_temp", "furnace_temperature", "quality_vision_sensor", "acoustic_emission", "machine_cycle_time", "coolant_flow", "gearbox_vibration", "compressor_discharge_pressure", "fan_motor_current", "power_meter", "grid_frequency", "battery_soc", "transformer_temp", "reactive_power", "power_factor_sensor", "harmonic_distortion_meter", "substation_voltage", "load_balancer_sensor", "diesel_generator_rpm", "energy_logger", "voltage_regulator", "current_transformer", "smart_relay", "capacitor_bank_sensor", "soil_moisture", "soil_ph", "greenhouse_co2", "leaf_wetness", "soil_ec", "irrigation_flow", "nutrient_sensor", "grow_light_intensity", "crop_weight_sensor", "weather_station_agri", "frost_sensor", "evapotranspiration_sensor", "heart_rate", "blood_oxygen", "infusion_rate", "ventilator_pressure", "ecg_sensor", "patient_temp", "blood_pressure_sensor", "respiratory_rate", "glucose_monitor", "syringe_pump_flow", "incubator_temp", "pulse_oximeter", "room_temperature", "occupancy", "hvac_power", "co2_indoor", "lighting_lux", "electricity_consumption", "water_usage_building", "elevator_motor_current", "fire_alarm_sensor", "access_control_sensor", "parking_sensor", "window_blind_actuator", "leak_detection_sensor", "generator_building", "ups_sensor_building", "air_quality_pm25", "uv_index", "noise_level", "air_quality_co2", "air_quality_no2", "air_quality_voc", "radiation_sensor", "pollen_sensor", "visibility_sensor", "barometric_pressure", "wind_speed_env", "precipitation_sensor", "water_flow", "water_ph", "chlorine_level", "turbidity_sensor", "dissolved_oxygen", "conductivity_sensor", "water_temperature", "pressure_water_pipe", "tank_level_sensor", "water_hardness", "nitrate_sensor", "leak_acoustic_sensor", "package_weight", "fuel_level", "cold_chain_temp", "gps_tracker", "vehicle_speed", "door_open_sensor", "shock_impact_sensor", "tilt_sensor", "humidity_cargo", "tire_pressure_sensor", "engine_diagnostics_obd", "rfid_tag_reader", "pv_power_output", "inverter_efficiency", "mppt_voltage", "solar_irradiance", "panel_temperature", "string_current", "dc_bus_voltage", "grid_tie_frequency", "battery_bank_soc", "charge_controller_temp", "inverter_ac_output", "panel_soiling_sensor", "shadow_detection_sensor", "combiner_box_current", "tracker_angle_sensor", "ev_battery_soc", "charger_power", "ev_motor_rpm", "cell_voltage_array", "battery_pack_temp", "charging_current", "regenerative_brake_sensor", "ev_motor_temp", "onboard_charger_ac_input", "dc_fast_charger_power", "battery_bms_sensor", "ev_range_estimator", "torque_sensor_ev", "coolant_temp_ev", "contactor_state", "insulation_resistance_sensor", "ev_cabin_temp", "charging_session_energy"];
type DeviceType = (typeof DEVICE_TYPES)[number];
type FeatureVersion = 'v1' | 'v2' | 'v3' | 'v4';
interface Reading {
    timestamp: number;
    value: number;
    unit?: string;
    metadata?: Record<string, unknown>;
}
interface AnalyzeRequest {
    deviceType: DeviceType;
    readings: Reading[];
    options?: {
        featureVersion?: FeatureVersion;
        windowSize?: number;
        includeRawFeatures?: boolean;
    };
}
interface AnalyzeResult {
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
interface Alert {
    level: 'info' | 'warning' | 'critical';
    message: string;
    threshold?: {
        expected: number;
        actual: number;
    };
}
interface PredictRequest {
    deviceType: DeviceType;
    readings: Reading[];
    horizon: number;
    confidence?: number;
}
interface PredictResult {
    predictions: {
        timestamp: number;
        value: number;
        lower: number;
        upper: number;
    }[];
    model: string;
    confidence: number;
}
interface AnomalyRequest {
    deviceType: DeviceType;
    readings: Reading[];
    sensitivity?: 'low' | 'medium' | 'high';
    method?: 'isolation_forest' | 'autoencoder' | 'statistical';
}
interface AnomalyResult {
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
interface HealthScoreRequest {
    deviceType: DeviceType;
    readings: Reading[];
    baselineReadings?: Reading[];
}
interface HealthScoreResult {
    score: number;
    status: 'healthy' | 'warning' | 'critical';
    factors: {
        name: string;
        contribution: number;
        status: 'good' | 'warning' | 'bad';
    }[];
    recommendations: string[];
}
interface StreamOptions {
    instanceId?: string;
    windowSize?: number;
    featureVersion?: FeatureVersion;
}
interface StreamEvent {
    type: 'analysis' | 'alert' | 'error' | 'connected' | 'disconnected';
    data: AnalyzeResult | Alert | Error | null;
    timestamp: number;
}
interface ApiResponse<T> {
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

interface ClientOptions {
    baseUrl?: string;
    timeout?: number;
    retries?: number;
}
declare class IoTClient {
    private readonly apiKey;
    private readonly http;
    private readonly retries;
    readonly isTestMode: boolean;
    constructor(apiKey: string, options?: ClientOptions);
    private setupInterceptors;
    request<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, data?: unknown, attempt?: number): Promise<ApiResponse<T>>;
    get<T>(path: string): Promise<ApiResponse<T>>;
    post<T>(path: string, data: unknown): Promise<ApiResponse<T>>;
    getStreamUrl(path: string): string;
    getApiKey(): string;
    private sleep;
}

declare class StreamClient {
    private readonly client;
    constructor(client: IoTClient);
    connect(deviceType: string, options?: StreamOptions): StreamConnection;
}
declare class StreamConnection extends EventEmitter {
    private readonly url;
    private readonly apiKey;
    private eventSource;
    private reconnectAttempts;
    private maxReconnectAttempts;
    private reconnectDelay;
    constructor(url: string, apiKey: string);
    private connect;
    private handleError;
    send(_readings: {
        timestamp: number;
        value: number;
    }[]): void;
    close(): void;
    get connected(): boolean;
}

interface MqttClientOptions {
    keepalive?: number;
    reconnectPeriod?: number;
    connectTimeout?: number;
}
declare class MqttClient extends EventEmitter {
    private client;
    private readonly apiKey;
    private readonly brokerUrl;
    private readonly options;
    private subscriptions;
    constructor(apiKey: string, brokerUrl: string, options?: MqttClientOptions);
    connect(): Promise<void>;
    private handleMessage;
    subscribe(deviceType: DeviceType, instanceId?: string): void;
    unsubscribe(deviceType: DeviceType, instanceId?: string): void;
    publish(deviceType: DeviceType, instanceId: string, readings: Reading[]): void;
    disconnect(): void;
    get connected(): boolean;
    get activeSubscriptions(): string[];
}

declare class AnalyzeClient {
    private readonly client;
    constructor(client: IoTClient);
    analyze(request: AnalyzeRequest): Promise<AnalyzeResult>;
    predict(request: PredictRequest): Promise<PredictResult>;
    detectAnomaly(request: AnomalyRequest): Promise<AnomalyResult>;
    getHealthScore(request: HealthScoreRequest): Promise<HealthScoreResult>;
    private validateAnalyze;
    private validatePredict;
    private validateAnomaly;
    private validateHealthScore;
    private validateDeviceType;
    private validateReadings;
}

declare class SensoitPulseError extends Error {
    readonly code: string;
    readonly statusCode?: number;
    readonly requestId?: string;
    readonly details?: Record<string, unknown>;
    constructor(message: string, code: string, options?: {
        statusCode?: number;
        requestId?: string;
        details?: Record<string, unknown>;
    });
}
declare class ApiError extends SensoitPulseError {
    constructor(message: string, statusCode: number, options?: {
        code?: string;
        requestId?: string;
        details?: Record<string, unknown>;
    });
}
declare class ValidationError extends SensoitPulseError {
    readonly field?: string;
    constructor(message: string, options?: {
        field?: string;
        details?: Record<string, unknown>;
    });
}
declare class RateLimitError extends SensoitPulseError {
    readonly retryAfter: number;
    readonly limit: number;
    readonly remaining: number;
    constructor(message: string, options: {
        retryAfter: number;
        limit: number;
        remaining: number;
        requestId?: string;
    });
}

declare class SensoitPulse {
    private client;
    private analyzeClient;
    private streamClient;
    private mqttClient;
    constructor(apiKey: string, options?: {
        baseUrl?: string;
        mqttUrl?: string;
    });
    get isTestMode(): boolean;
    analyze(request: AnalyzeRequest): Promise<AnalyzeResult>;
    predict(request: PredictRequest): Promise<PredictResult>;
    detectAnomaly(request: AnomalyRequest): Promise<AnomalyResult>;
    getHealthScore(request: HealthScoreRequest): Promise<HealthScoreResult>;
    stream(deviceType: string, options?: StreamOptions): StreamConnection;
    mqtt(): MqttClient;
}

export { AnalyzeClient, type AnalyzeRequest, type AnalyzeResult, type AnomalyRequest, type AnomalyResult, ApiError, DEVICE_CATEGORIES, DEVICE_TYPES, type DeviceCategory, type DeviceType, type FeatureVersion, type HealthScoreRequest, type HealthScoreResult, IoTClient, MqttClient, type PredictRequest, type PredictResult, RateLimitError, type Reading, SensoitPulse, SensoitPulseError, StreamClient, type StreamEvent, type StreamOptions, ValidationError, SensoitPulse as default };
