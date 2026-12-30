'use strict';
// GERADO PELO CBT SIMULATION STUDIO V6.0 R5. Edite pelo Projeto Visual.
const { createModel } = require('./engine');
const extension = require('./custom');
// Definição dos equipamentos, parâmetros e conexões.
const project = {
    "schema": "cbt.visual/1",
    "name": "SIM_02",
    "profile": "motorcc",
    "objects": [
        {
            "id": "BAT_01",
            "type": "mc_source",
            "label": "Bateria 24 V",
            "x": 180,
            "y": 240,
            "rotation": 90,
            "scale": 1.2,
            "params": {
                "voltage": 24
            }
        },
        {
            "id": "DJ_01",
            "type": "mc_breaker",
            "label": "DJ-01",
            "x": 420,
            "y": 125,
            "rotation": 0,
            "scale": 1.1,
            "params": {
                "closed": 0,
                "limit": 30
            }
        },
        {
            "id": "M_01",
            "type": "mc_motor",
            "label": "Motor CC",
            "x": 680,
            "y": 240,
            "rotation": 90,
            "scale": 1.4,
            "params": {
                "R": 1.2,
                "L": 0.02,
                "K": 0.12,
                "J": 0.02,
                "B": 0.002,
                "load": 0.3
            }
        },
        {
            "id": "RET_01",
            "type": "mc_bus",
            "label": "Retorno",
            "x": 180,
            "y": 410,
            "rotation": 0,
            "scale": 1,
            "params": {}
        },
        {
            "id": "RET_02",
            "type": "mc_bus",
            "label": "",
            "x": 680,
            "y": 410,
            "rotation": 0,
            "scale": 1,
            "params": {}
        },
        {
            "id": "IND_01",
            "type": "meter",
            "label": "Rotação",
            "x": 430,
            "y": 540,
            "rotation": 0,
            "scale": 1.3,
            "params": {}
        },
        {
            "id": "TITLE",
            "type": "text",
            "label": "SIM 02 — Motor CC de fluxo constante",
            "x": 420,
            "y": 45,
            "rotation": 0,
            "scale": 1.3,
            "params": {}
        }
    ],
    "connections": [
        {
            "id": "C_1",
            "from": {
                "id": "BAT_01",
                "port": "a"
            },
            "to": {
                "id": "DJ_01",
                "port": "a"
            }
        },
        {
            "id": "C_2",
            "from": {
                "id": "DJ_01",
                "port": "b"
            },
            "to": {
                "id": "M_01",
                "port": "a"
            }
        },
        {
            "id": "C_3",
            "from": {
                "id": "M_01",
                "port": "b"
            },
            "to": {
                "id": "RET_02",
                "port": "top"
            }
        },
        {
            "id": "C_4",
            "from": {
                "id": "RET_02",
                "port": "a"
            },
            "to": {
                "id": "RET_01",
                "port": "b"
            }
        },
        {
            "id": "C_5",
            "from": {
                "id": "RET_01",
                "port": "top"
            },
            "to": {
                "id": "BAT_01",
                "port": "b"
            }
        },
        {
            "id": "C_6",
            "from": {
                "id": "M_01",
                "port": "measure"
            },
            "to": {
                "id": "IND_01",
                "port": "input"
            }
        }
    ]
};

module.exports = function () {
    return createModel(project, extension);
};
