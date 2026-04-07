"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  AnalyzeClient: () => AnalyzeClient,
  ApiError: () => ApiError,
  DEVICE_CATEGORIES: () => DEVICE_CATEGORIES,
  DEVICE_TYPES: () => DEVICE_TYPES,
  IoTClient: () => IoTClient,
  MqttClient: () => MqttClient,
  RateLimitError: () => RateLimitError,
  SensoitPulse: () => SensoitPulse,
  SensoitPulseError: () => SensoitPulseError,
  StreamClient: () => StreamClient,
  ValidationError: () => ValidationError,
  default: () => index_default
});
module.exports = __toCommonJS(index_exports);

// src/client.ts
var import_axios = __toESM(require("axios"));

// src/errors.ts
var SensoitPulseError = class _SensoitPulseError extends Error {
  code;
  statusCode;
  requestId;
  details;
  constructor(message, code, options) {
    super(message);
    this.name = "SensoitPulseError";
    this.code = code;
    this.statusCode = options?.statusCode;
    this.requestId = options?.requestId;
    this.details = options?.details;
    Object.setPrototypeOf(this, _SensoitPulseError.prototype);
  }
};
var ApiError = class _ApiError extends SensoitPulseError {
  constructor(message, statusCode, options) {
    super(message, options?.code ?? "API_ERROR", {
      statusCode,
      requestId: options?.requestId,
      details: options?.details
    });
    this.name = "ApiError";
    Object.setPrototypeOf(this, _ApiError.prototype);
  }
};
var ValidationError = class _ValidationError extends SensoitPulseError {
  field;
  constructor(message, options) {
    super(message, "VALIDATION_ERROR", {
      details: options?.details
    });
    this.name = "ValidationError";
    this.field = options?.field;
    Object.setPrototypeOf(this, _ValidationError.prototype);
  }
};
var RateLimitError = class _RateLimitError extends SensoitPulseError {
  retryAfter;
  limit;
  remaining;
  constructor(message, options) {
    super(message, "RATE_LIMIT_EXCEEDED", {
      statusCode: 429,
      requestId: options.requestId,
      details: {
        retryAfter: options.retryAfter,
        limit: options.limit,
        remaining: options.remaining
      }
    });
    this.name = "RateLimitError";
    this.retryAfter = options.retryAfter;
    this.limit = options.limit;
    this.remaining = options.remaining;
    Object.setPrototypeOf(this, _RateLimitError.prototype);
  }
};
var AuthenticationError = class _AuthenticationError extends SensoitPulseError {
  constructor(message = "Invalid or expired API key") {
    super(message, "AUTHENTICATION_ERROR", { statusCode: 401 });
    this.name = "AuthenticationError";
    Object.setPrototypeOf(this, _AuthenticationError.prototype);
  }
};
var DeviceTypeError = class _DeviceTypeError extends SensoitPulseError {
  deviceType;
  constructor(deviceType) {
    super(
      `Unknown device type: ${deviceType}`,
      "INVALID_DEVICE_TYPE",
      { details: { deviceType } }
    );
    this.name = "DeviceTypeError";
    this.deviceType = deviceType;
    Object.setPrototypeOf(this, _DeviceTypeError.prototype);
  }
};
var StreamError = class _StreamError extends SensoitPulseError {
  constructor(message, details) {
    super(message, "STREAM_ERROR", { details });
    this.name = "StreamError";
    Object.setPrototypeOf(this, _StreamError.prototype);
  }
};
var MqttError = class _MqttError extends SensoitPulseError {
  constructor(message, details) {
    super(message, "MQTT_ERROR", { details });
    this.name = "MqttError";
    Object.setPrototypeOf(this, _MqttError.prototype);
  }
};

// src/client.ts
var DEFAULT_BASE_URL = "https://api.sensoit.com/v1";
var IoTClient = class {
  apiKey;
  http;
  retries;
  isTestMode;
  constructor(apiKey, options = {}) {
    this.apiKey = apiKey;
    this.isTestMode = apiKey.startsWith("si_test_");
    this.retries = options.retries ?? 3;
    this.http = import_axios.default.create({
      baseURL: options.baseUrl ?? DEFAULT_BASE_URL,
      timeout: options.timeout ?? 3e4,
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-SDK-Version": "1.0.0",
        "X-SDK-Language": "node"
      }
    });
    this.setupInterceptors();
  }
  setupInterceptors() {
    this.http.interceptors.response.use(
      (response) => response,
      (error) => {
        if (!error.response) {
          throw new ApiError(
            "Network error: Unable to reach the API",
            0,
            { code: "NETWORK_ERROR" }
          );
        }
        const { status, data, headers } = error.response;
        const requestId = headers["x-request-id"];
        const errorData = data?.error;
        switch (status) {
          case 401:
            throw new AuthenticationError(errorData?.message);
          case 429:
            throw new RateLimitError(errorData?.message ?? "Rate limit exceeded", {
              retryAfter: parseInt(headers["retry-after"], 10) || 60,
              limit: parseInt(headers["x-ratelimit-limit"], 10) || 0,
              remaining: parseInt(headers["x-ratelimit-remaining"], 10) || 0,
              ...requestId && { requestId }
            });
          default:
            throw new ApiError(
              errorData?.message ?? "An unexpected error occurred",
              status,
              {
                ...errorData?.code && { code: errorData.code },
                ...requestId && { requestId }
              }
            );
        }
      }
    );
  }
  async request(method, path, data, attempt = 1) {
    try {
      const response = await this.http.request({
        method,
        url: path,
        data
      });
      return response.data;
    } catch (error) {
      if (error instanceof RateLimitError && attempt < this.retries) {
        await this.sleep(error.retryAfter * 1e3);
        return this.request(method, path, data, attempt + 1);
      }
      throw error;
    }
  }
  async get(path) {
    return this.request("GET", path);
  }
  async post(path, data) {
    return this.request("POST", path, data);
  }
  getStreamUrl(path) {
    const baseUrl = this.http.defaults.baseURL ?? DEFAULT_BASE_URL;
    return `${baseUrl}${path}`;
  }
  getApiKey() {
    return this.apiKey;
  }
  sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
};

// src/types.ts
var DEVICE_CATEGORIES = [
  "manufacturing",
  "energy",
  "agriculture",
  "healthcare",
  "smart_building",
  "environmental",
  "water",
  "logistics",
  "solar",
  "ev"
];
var MANUFACTURING_DEVICES = [
  "vibration_sensor",
  "motor_current",
  "spindle_speed",
  "cnc_tool_wear",
  "conveyor_belt_speed",
  "hydraulic_pressure",
  "pneumatic_pressure",
  "welding_current",
  "robot_arm_torque",
  "press_force",
  "lathe_rpm",
  "injection_mold_temp",
  "furnace_temperature",
  "quality_vision_sensor",
  "acoustic_emission",
  "machine_cycle_time",
  "coolant_flow",
  "gearbox_vibration",
  "compressor_discharge_pressure",
  "fan_motor_current"
];
var ENERGY_DEVICES = [
  "power_meter",
  "grid_frequency",
  "battery_soc",
  "transformer_temp",
  "reactive_power",
  "power_factor_sensor",
  "harmonic_distortion_meter",
  "substation_voltage",
  "load_balancer_sensor",
  "diesel_generator_rpm",
  "energy_logger",
  "voltage_regulator",
  "current_transformer",
  "smart_relay",
  "capacitor_bank_sensor"
];
var AGRICULTURE_DEVICES = [
  "soil_moisture",
  "soil_ph",
  "greenhouse_co2",
  "leaf_wetness",
  "soil_ec",
  "irrigation_flow",
  "nutrient_sensor",
  "grow_light_intensity",
  "crop_weight_sensor",
  "weather_station_agri",
  "frost_sensor",
  "evapotranspiration_sensor"
];
var HEALTHCARE_DEVICES = [
  "heart_rate",
  "blood_oxygen",
  "infusion_rate",
  "ventilator_pressure",
  "ecg_sensor",
  "patient_temp",
  "blood_pressure_sensor",
  "respiratory_rate",
  "glucose_monitor",
  "syringe_pump_flow",
  "incubator_temp",
  "pulse_oximeter"
];
var SMART_BUILDING_DEVICES = [
  "room_temperature",
  "occupancy",
  "hvac_power",
  "co2_indoor",
  "lighting_lux",
  "electricity_consumption",
  "water_usage_building",
  "elevator_motor_current",
  "fire_alarm_sensor",
  "access_control_sensor",
  "parking_sensor",
  "window_blind_actuator",
  "leak_detection_sensor",
  "generator_building",
  "ups_sensor_building"
];
var ENVIRONMENTAL_DEVICES = [
  "air_quality_pm25",
  "uv_index",
  "noise_level",
  "air_quality_co2",
  "air_quality_no2",
  "air_quality_voc",
  "radiation_sensor",
  "pollen_sensor",
  "visibility_sensor",
  "barometric_pressure",
  "wind_speed_env",
  "precipitation_sensor"
];
var WATER_DEVICES = [
  "water_flow",
  "water_ph",
  "chlorine_level",
  "turbidity_sensor",
  "dissolved_oxygen",
  "conductivity_sensor",
  "water_temperature",
  "pressure_water_pipe",
  "tank_level_sensor",
  "water_hardness",
  "nitrate_sensor",
  "leak_acoustic_sensor"
];
var LOGISTICS_DEVICES = [
  "package_weight",
  "fuel_level",
  "cold_chain_temp",
  "gps_tracker",
  "vehicle_speed",
  "door_open_sensor",
  "shock_impact_sensor",
  "tilt_sensor",
  "humidity_cargo",
  "tire_pressure_sensor",
  "engine_diagnostics_obd",
  "rfid_tag_reader"
];
var SOLAR_DEVICES = [
  "pv_power_output",
  "inverter_efficiency",
  "mppt_voltage",
  "solar_irradiance",
  "panel_temperature",
  "string_current",
  "dc_bus_voltage",
  "grid_tie_frequency",
  "battery_bank_soc",
  "charge_controller_temp",
  "inverter_ac_output",
  "panel_soiling_sensor",
  "shadow_detection_sensor",
  "combiner_box_current",
  "tracker_angle_sensor"
];
var EV_DEVICES = [
  "ev_battery_soc",
  "charger_power",
  "ev_motor_rpm",
  "cell_voltage_array",
  "battery_pack_temp",
  "charging_current",
  "regenerative_brake_sensor",
  "ev_motor_temp",
  "onboard_charger_ac_input",
  "dc_fast_charger_power",
  "battery_bms_sensor",
  "ev_range_estimator",
  "torque_sensor_ev",
  "coolant_temp_ev",
  "contactor_state",
  "insulation_resistance_sensor",
  "ev_cabin_temp",
  "charging_session_energy"
];
var DEVICE_TYPES = [
  ...MANUFACTURING_DEVICES,
  ...ENERGY_DEVICES,
  ...AGRICULTURE_DEVICES,
  ...HEALTHCARE_DEVICES,
  ...SMART_BUILDING_DEVICES,
  ...ENVIRONMENTAL_DEVICES,
  ...WATER_DEVICES,
  ...LOGISTICS_DEVICES,
  ...SOLAR_DEVICES,
  ...EV_DEVICES
];

// src/analyze.ts
var AnalyzeClient = class {
  constructor(client) {
    this.client = client;
  }
  async analyze(request) {
    this.validateAnalyze(request);
    const response = await this.client.post("/analyze", request);
    if (!response.success || !response.data) {
      throw new Error(response.error?.message ?? "Analysis failed");
    }
    return response.data;
  }
  async predict(request) {
    this.validatePredict(request);
    const response = await this.client.post("/predict", request);
    if (!response.success || !response.data) {
      throw new Error(response.error?.message ?? "Prediction failed");
    }
    return response.data;
  }
  async detectAnomaly(request) {
    this.validateAnomaly(request);
    const response = await this.client.post("/anomaly", request);
    if (!response.success || !response.data) {
      throw new Error(response.error?.message ?? "Anomaly detection failed");
    }
    return response.data;
  }
  async getHealthScore(request) {
    this.validateHealthScore(request);
    const response = await this.client.post("/health-score", request);
    if (!response.success || !response.data) {
      throw new Error(response.error?.message ?? "Health score calculation failed");
    }
    return response.data;
  }
  validateAnalyze(request) {
    this.validateDeviceType(request.deviceType);
    this.validateReadings(request.readings);
    if (request.options?.windowSize !== void 0) {
      if (request.options.windowSize < 10 || request.options.windowSize > 1e3) {
        throw new ValidationError("Window size must be between 10 and 1000", {
          field: "options.windowSize"
        });
      }
    }
  }
  validatePredict(request) {
    this.validateDeviceType(request.deviceType);
    this.validateReadings(request.readings);
    if (request.horizon < 1 || request.horizon > 100) {
      throw new ValidationError("Horizon must be between 1 and 100", {
        field: "horizon"
      });
    }
    if (request.confidence !== void 0) {
      if (request.confidence < 0.5 || request.confidence > 0.99) {
        throw new ValidationError("Confidence must be between 0.5 and 0.99", {
          field: "confidence"
        });
      }
    }
  }
  validateAnomaly(request) {
    this.validateDeviceType(request.deviceType);
    this.validateReadings(request.readings);
    if (request.sensitivity && !["low", "medium", "high"].includes(request.sensitivity)) {
      throw new ValidationError("Sensitivity must be low, medium, or high", {
        field: "sensitivity"
      });
    }
    if (request.method && !["isolation_forest", "autoencoder", "statistical"].includes(request.method)) {
      throw new ValidationError(
        "Method must be isolation_forest, autoencoder, or statistical",
        { field: "method" }
      );
    }
  }
  validateHealthScore(request) {
    this.validateDeviceType(request.deviceType);
    this.validateReadings(request.readings);
    if (request.baselineReadings) {
      this.validateReadings(request.baselineReadings, "baselineReadings");
    }
  }
  validateDeviceType(deviceType) {
    if (!DEVICE_TYPES.includes(deviceType)) {
      throw new DeviceTypeError(deviceType);
    }
  }
  validateReadings(readings, fieldName = "readings") {
    if (!readings || !Array.isArray(readings)) {
      throw new ValidationError(`${fieldName} must be an array`, { field: fieldName });
    }
    if (readings.length === 0) {
      throw new ValidationError(`At least one reading is required`, { field: fieldName });
    }
    if (readings.length > 1e4) {
      throw new ValidationError(`Maximum 10000 readings per request`, { field: fieldName });
    }
    for (let i = 0; i < readings.length; i++) {
      const reading = readings[i];
      if (!reading || typeof reading !== "object") {
        throw new ValidationError(`Invalid reading at index ${i}`, {
          field: `${fieldName}[${i}]`
        });
      }
      if (typeof reading.timestamp !== "number") {
        throw new ValidationError(`Invalid timestamp at index ${i}`, {
          field: `${fieldName}[${i}].timestamp`
        });
      }
      if (typeof reading.value !== "number" || isNaN(reading.value)) {
        throw new ValidationError(`Invalid value at index ${i}`, {
          field: `${fieldName}[${i}].value`
        });
      }
    }
  }
};

// src/stream.ts
var import_eventsource = __toESM(require("eventsource"));
var import_events = require("events");
var StreamClient = class {
  constructor(client) {
    this.client = client;
  }
  connect(deviceType, options = {}) {
    if (!DEVICE_TYPES.includes(deviceType)) {
      throw new DeviceTypeError(deviceType);
    }
    const params = new URLSearchParams();
    if (options.instanceId) params.set("instanceId", options.instanceId);
    if (options.windowSize) params.set("windowSize", String(options.windowSize));
    if (options.featureVersion) params.set("featureVersion", options.featureVersion);
    const queryString = params.toString();
    const path = `/stream/${deviceType}${queryString ? `?${queryString}` : ""}`;
    const url = this.client.getStreamUrl(path);
    return new StreamConnection(url, this.client.getApiKey());
  }
};
var StreamConnection = class extends import_events.EventEmitter {
  constructor(url, apiKey) {
    super();
    this.url = url;
    this.apiKey = apiKey;
    this.connect();
  }
  eventSource = null;
  reconnectAttempts = 0;
  maxReconnectAttempts = 5;
  reconnectDelay = 1e3;
  connect() {
    this.eventSource = new import_eventsource.default(this.url, {
      headers: {
        Authorization: `Bearer ${this.apiKey}`
      }
    });
    this.eventSource.onopen = () => {
      this.reconnectAttempts = 0;
      const event = {
        type: "connected",
        data: null,
        timestamp: Date.now()
      };
      this.emit("connected", event);
    };
    this.eventSource.onmessage = (message) => {
      try {
        const data = JSON.parse(message.data);
        const event = {
          type: "analysis",
          data,
          timestamp: Date.now()
        };
        this.emit("data", event);
        this.emit("analysis", event.data);
      } catch (error) {
        this.emit("error", new StreamError("Failed to parse stream message"));
      }
    };
    this.eventSource.addEventListener("alert", (message) => {
      try {
        const data = JSON.parse(message.data);
        const event = {
          type: "alert",
          data,
          timestamp: Date.now()
        };
        this.emit("alert", event.data);
      } catch (error) {
        this.emit("error", new StreamError("Failed to parse alert message"));
      }
    });
    this.eventSource.onerror = () => {
      this.handleError();
    };
  }
  handleError() {
    if (this.eventSource) {
      this.eventSource.close();
    }
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
      setTimeout(() => {
        this.emit("reconnecting", { attempt: this.reconnectAttempts });
        this.connect();
      }, delay);
    } else {
      const event = {
        type: "disconnected",
        data: null,
        timestamp: Date.now()
      };
      this.emit("disconnected", event);
      this.emit("error", new StreamError("Max reconnection attempts reached"));
    }
  }
  send(_readings) {
    this.emit("warning", "SSE streams are read-only. Use MQTT for bidirectional communication.");
  }
  close() {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    const event = {
      type: "disconnected",
      data: null,
      timestamp: Date.now()
    };
    this.emit("disconnected", event);
  }
  get connected() {
    return this.eventSource?.readyState === import_eventsource.default.OPEN;
  }
};

// src/mqtt.ts
var import_mqtt = __toESM(require("mqtt"));
var import_events2 = require("events");
var MqttClient = class extends import_events2.EventEmitter {
  client = null;
  apiKey;
  brokerUrl;
  options;
  subscriptions = /* @__PURE__ */ new Set();
  constructor(apiKey, brokerUrl, options = {}) {
    super();
    this.apiKey = apiKey;
    this.brokerUrl = brokerUrl;
    this.options = options;
  }
  async connect() {
    return new Promise((resolve, reject) => {
      const clientOptions = {
        username: "api",
        password: this.apiKey,
        keepalive: this.options.keepalive ?? 60,
        reconnectPeriod: this.options.reconnectPeriod ?? 5e3,
        connectTimeout: this.options.connectTimeout ?? 3e4,
        clean: true
      };
      this.client = import_mqtt.default.connect(this.brokerUrl, clientOptions);
      this.client.on("connect", () => {
        this.emit("connected");
        resolve();
      });
      this.client.on("error", (error) => {
        const mqttError = new MqttError(error.message);
        this.emit("error", mqttError);
        if (!this.client?.connected) {
          reject(mqttError);
        }
      });
      this.client.on("close", () => {
        this.emit("disconnected");
      });
      this.client.on("reconnect", () => {
        this.emit("reconnecting");
      });
      this.client.on("message", (topic, payload) => {
        this.handleMessage(topic, payload);
      });
    });
  }
  handleMessage(topic, payload) {
    try {
      const data = JSON.parse(payload.toString());
      const parts = topic.split("/");
      if (parts[0] === "sensoit") {
        const messageType = parts[1];
        const deviceType = parts[2];
        const instanceId = parts[3];
        switch (messageType) {
          case "analysis":
            this.emit("analysis", {
              deviceType,
              instanceId,
              data
            });
            break;
          case "alert":
            this.emit("alert", {
              deviceType,
              instanceId,
              data
            });
            break;
          default:
            this.emit("message", { topic, data });
        }
      } else {
        this.emit("message", { topic, data });
      }
    } catch (error) {
      this.emit("error", new MqttError("Failed to parse MQTT message"));
    }
  }
  subscribe(deviceType, instanceId) {
    if (!this.client?.connected) {
      throw new MqttError("MQTT client not connected");
    }
    if (!DEVICE_TYPES.includes(deviceType)) {
      throw new DeviceTypeError(deviceType);
    }
    const topic = instanceId ? `sensoit/+/${deviceType}/${instanceId}` : `sensoit/+/${deviceType}/#`;
    this.client.subscribe(topic, (error) => {
      if (error) {
        this.emit("error", new MqttError(`Failed to subscribe: ${error.message}`));
      } else {
        this.subscriptions.add(topic);
        this.emit("subscribed", { topic, deviceType, instanceId });
      }
    });
  }
  unsubscribe(deviceType, instanceId) {
    if (!this.client?.connected) {
      throw new MqttError("MQTT client not connected");
    }
    const topic = instanceId ? `sensoit/+/${deviceType}/${instanceId}` : `sensoit/+/${deviceType}/#`;
    this.client.unsubscribe(topic, (error) => {
      if (error) {
        this.emit("error", new MqttError(`Failed to unsubscribe: ${error.message}`));
      } else {
        this.subscriptions.delete(topic);
        this.emit("unsubscribed", { topic, deviceType, instanceId });
      }
    });
  }
  publish(deviceType, instanceId, readings) {
    if (!this.client?.connected) {
      throw new MqttError("MQTT client not connected");
    }
    if (!DEVICE_TYPES.includes(deviceType)) {
      throw new DeviceTypeError(deviceType);
    }
    const topic = `sensoit/data/${deviceType}/${instanceId}`;
    const payload = JSON.stringify({ readings, timestamp: Date.now() });
    this.client.publish(topic, payload, { qos: 1 }, (error) => {
      if (error) {
        this.emit("error", new MqttError(`Failed to publish: ${error.message}`));
      } else {
        this.emit("published", { topic, readingCount: readings.length });
      }
    });
  }
  disconnect() {
    if (this.client) {
      this.client.end(true);
      this.client = null;
      this.subscriptions.clear();
    }
  }
  get connected() {
    return this.client?.connected ?? false;
  }
  get activeSubscriptions() {
    return Array.from(this.subscriptions);
  }
};

// src/index.ts
var SensoitPulse = class {
  client;
  analyzeClient;
  streamClient;
  mqttClient = null;
  constructor(apiKey, options = {}) {
    if (!apiKey) {
      throw new Error("API key is required");
    }
    if (!apiKey.startsWith("si_live_") && !apiKey.startsWith("si_test_")) {
      throw new Error("Invalid API key format. Expected si_live_* or si_test_*");
    }
    this.client = new IoTClient(apiKey, options);
    this.analyzeClient = new AnalyzeClient(this.client);
    this.streamClient = new StreamClient(this.client);
    if (options.mqttUrl) {
      this.mqttClient = new MqttClient(apiKey, options.mqttUrl);
    }
  }
  get isTestMode() {
    return this.client.isTestMode;
  }
  async analyze(request) {
    return this.analyzeClient.analyze(request);
  }
  async predict(request) {
    return this.analyzeClient.predict(request);
  }
  async detectAnomaly(request) {
    return this.analyzeClient.detectAnomaly(request);
  }
  async getHealthScore(request) {
    return this.analyzeClient.getHealthScore(request);
  }
  stream(deviceType, options) {
    return this.streamClient.connect(deviceType, options);
  }
  mqtt() {
    if (!this.mqttClient) {
      throw new Error("MQTT not configured. Provide mqttUrl in constructor options.");
    }
    return this.mqttClient;
  }
};
var index_default = SensoitPulse;
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AnalyzeClient,
  ApiError,
  DEVICE_CATEGORIES,
  DEVICE_TYPES,
  IoTClient,
  MqttClient,
  RateLimitError,
  SensoitPulse,
  SensoitPulseError,
  StreamClient,
  ValidationError
});
