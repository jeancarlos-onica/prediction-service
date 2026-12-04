const predictionService = require("../services/prediction.service");

function health(req, res) {
    res.status(200).json({
        status: "ok",
        service: "prediction-service"
    });
}

function ready(req, res) {
    if (!predictionService.isReady()) {
        return res.status(503).json({
            ready: false,
            modelVersion: "v1.0",
            message: "Model is not ready"
        });
    }

    res.status(200).json({
        ready: true,
        modelVersion: "v1.0"
    });
}

// Consultar características
function getFeatures(req, res) {
    res.json({
        features: predictionService.getFeatures()
    });
}

// Procesar petición de predicción
async function predict(req, res) {
    try {
        const { features, meta } = req.body || {};

        const { prediction, latencyMs } =
                await predictionService.predict(features);

        const saved = await predictionService.savePrediction({
            dataId: meta && meta.dataId ? meta.dataId : null,
            features,
            prediction,
            featureCount: meta && typeof meta.featureCount === "number"
                ? meta.featureCount
                : features.length,
            source: meta && meta.source ? meta.source : null,
            correlationId: meta && meta.correlationId ? meta.correlationId : null,
            latencyMs
        });

        res.status(201).json({
            predictionId: saved._id.toString(),
            prediction: saved.prediction,
            timestamp: saved.timestamp.toISOString(),
            latencyMs: saved.latencyMs
        });

    } catch (error) {
        console.error(error);

        res.status(error.status || 500).json({
            error: error.status === 400 || error.status === 503
                ? error.message
                : "Error al ejecutar la predicción"
        });
    }
}

module.exports = {
    health,
    ready,
    getFeatures,
    predict
};
