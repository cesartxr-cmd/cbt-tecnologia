'use strict';
// GERADO PELO CBT SIMULATION STUDIO V6.0 R5. Edite pelo Projeto Visual.
const { createModel } = require('./engine');
const extension = require('./custom');
// Definição dos equipamentos, parâmetros e conexões.
const project = {
    "schema": "cbt.visual/1",
    "name": "SIM_01",
    "profile": "bc",
    "objects": [
        {
            "id": "DG2",
            "type": "bc_gen",
            "label": "DG2",
            "x": 280,
            "y": 100,
            "rotation": 0,
            "scale": 1,
            "params": {
                "nominal": 1800,
                "ready": 1750,
                "response": 0.77,
                "engine": 0
            }
        },
        {
            "id": "DG1",
            "type": "bc_gen",
            "label": "DG1",
            "x": 780,
            "y": 100,
            "rotation": 0,
            "scale": 1,
            "params": {
                "nominal": 1800,
                "ready": 1750,
                "response": 0.77,
                "engine": 0
            }
        },
        {
            "id": "DGE",
            "type": "bc_gen",
            "label": "DGE",
            "x": 1390,
            "y": 480,
            "rotation": 0,
            "scale": 1,
            "params": {
                "nominal": 1800,
                "ready": 1750,
                "response": 0.77,
                "engine": 0
            }
        },
        {
            "id": "DJ_12",
            "type": "bc_breaker",
            "label": "DJ-12",
            "x": 280,
            "y": 230,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DGMS2 · D202"
        },
        {
            "id": "DJ_01",
            "type": "bc_breaker",
            "label": "DJ-01",
            "x": 780,
            "y": 230,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DGMS1 · D200"
        },
        {
            "id": "DGMS2",
            "type": "bc_bus",
            "label": "DGMS2",
            "x": 280,
            "y": 360,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            },
            "board": "DGMS2 · D202"
        },
        {
            "id": "DGMS1",
            "type": "bc_bus",
            "label": "DGMS1",
            "x": 780,
            "y": 360,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            },
            "board": "DGMS1 · D200"
        },
        {
            "id": "CPI2",
            "type": "bc_cpi",
            "label": "CPI2",
            "x": 150,
            "y": 260,
            "rotation": 0,
            "scale": 1,
            "params": {
                "isolation": 900,
                "alarm": 100,
                "fault": 50
            },
            "board": "DGMS2 · D202"
        },
        {
            "id": "CPI1",
            "type": "bc_cpi",
            "label": "CPI1",
            "x": 910,
            "y": 260,
            "rotation": 0,
            "scale": 1,
            "params": {
                "isolation": 850,
                "alarm": 100,
                "fault": 50
            },
            "board": "DGMS1 · D200"
        },
        {
            "id": "DJ_13",
            "type": "bc_breaker",
            "label": "DJ-13",
            "x": 110,
            "y": 480,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DGMS2 · D202"
        },
        {
            "id": "DCMS_E4",
            "type": "bc_load",
            "label": "DCMS E4",
            "x": 110,
            "y": 610,
            "rotation": 0,
            "scale": 1,
            "params": {
                "power": 0
            },
            "visualKind": "board"
        },
        {
            "id": "DJ_14",
            "type": "bc_breaker",
            "label": "DJ-14",
            "x": 410,
            "y": 360,
            "rotation": 0,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DGMS2 · D202"
        },
        {
            "id": "TIE",
            "type": "bc_bus",
            "label": "Interligação",
            "x": 530,
            "y": 360,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            }
        },
        {
            "id": "DJ_15",
            "type": "bc_breaker",
            "label": "DJ-15",
            "x": 650,
            "y": 360,
            "rotation": 0,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DGMS1 · D200"
        },
        {
            "id": "DJ_02",
            "type": "bc_breaker",
            "label": "DJ-02",
            "x": 1010,
            "y": 360,
            "rotation": 0,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DGMS1 · D200"
        },
        {
            "id": "RESERVA",
            "type": "bc_load",
            "label": "Reserva DJ-02",
            "x": 1140,
            "y": 360,
            "rotation": 270,
            "scale": 1,
            "params": {
                "power": 0
            },
            "visualKind": "reserve_output"
        },
        {
            "id": "DJ_03",
            "type": "bc_breaker",
            "label": "DJ-03",
            "x": 780,
            "y": 470,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DGMS1 · D200"
        },
        {
            "id": "DJ_04",
            "type": "bc_breaker",
            "label": "DJ-04",
            "x": 780,
            "y": 650,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DCMS E3"
        },
        {
            "id": "DCMS_E3",
            "type": "bc_bus",
            "label": "DCMS E3 · 24 VCC",
            "x": 780,
            "y": 710,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            },
            "board": "DCMS E3"
        },
        {
            "id": "QE200",
            "type": "bc_load",
            "label": "QE200 / DCSS E3",
            "x": 1120,
            "y": 480,
            "rotation": 180,
            "scale": 1,
            "params": {
                "power": 0
            },
            "visualKind": "external_interface"
        },
        {
            "id": "DJ_05",
            "type": "bc_breaker",
            "label": "DJ-05",
            "x": 1120,
            "y": 650,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DCMS E3"
        },
        {
            "id": "DJ_08",
            "type": "bc_breaker",
            "label": "DJ-08",
            "x": 1390,
            "y": 710,
            "rotation": 0,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DCMS E3"
        },
        {
            "id": "RAMAL_A",
            "type": "bc_bus",
            "label": "",
            "x": 330,
            "y": 710,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            },
            "board": "DCMS E3"
        },
        {
            "id": "RAMAL_B",
            "type": "bc_bus",
            "label": "",
            "x": 570,
            "y": 710,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            },
            "board": "DCMS E3"
        },
        {
            "id": "RAMAL_C",
            "type": "bc_bus",
            "label": "",
            "x": 1000,
            "y": 710,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            },
            "board": "DCMS E3"
        },
        {
            "id": "RAMAL_D",
            "type": "bc_bus",
            "label": "",
            "x": 1210,
            "y": 710,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            },
            "board": "DCMS E3"
        },
        {
            "id": "DJ_07",
            "type": "bc_breaker",
            "label": "DJ-07",
            "x": 330,
            "y": 830,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DCMS E3"
        },
        {
            "id": "DCMS_NE3",
            "type": "bc_bus",
            "label": "DCMS NE3",
            "x": 330,
            "y": 1010,
            "rotation": 0,
            "scale": 1,
            "params": {
                "voltage": 24
            },
            "board": "DCMS NE3"
        },
        {
            "id": "DJ_11",
            "type": "bc_breaker",
            "label": "DJ-11",
            "x": 330,
            "y": 1120,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DCMS NE3"
        },
        {
            "id": "DCSS_NE3",
            "type": "bc_load",
            "label": "DCSS NE3",
            "x": 330,
            "y": 1260,
            "rotation": 0,
            "scale": 1,
            "params": {
                "power": 0
            },
            "visualKind": "board"
        },
        {
            "id": "DJ_09",
            "type": "bc_breaker",
            "label": "DJ-09",
            "x": 570,
            "y": 830,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DCMS E3"
        },
        {
            "id": "DCAC1",
            "type": "bc_load",
            "label": "DC/AC 1",
            "x": 570,
            "y": 980,
            "rotation": 0,
            "scale": 1,
            "params": {
                "power": 20
            },
            "visualKind": "converter_dcac"
        },
        {
            "id": "DJ_10",
            "type": "bc_breaker",
            "label": "DJ-10",
            "x": 1000,
            "y": 830,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DCMS E3"
        },
        {
            "id": "DCAC2",
            "type": "bc_load",
            "label": "DC/AC 2",
            "x": 1000,
            "y": 980,
            "rotation": 0,
            "scale": 1,
            "params": {
                "power": 20
            },
            "visualKind": "converter_dcac"
        },
        {
            "id": "DJ_06",
            "type": "bc_breaker",
            "label": "DJ-06",
            "x": 1210,
            "y": 830,
            "rotation": 90,
            "scale": 1,
            "params": {
                "closed": 0
            },
            "board": "DCMS E3"
        },
        {
            "id": "DCMS1",
            "type": "bc_load",
            "label": "DCMS1",
            "x": 1210,
            "y": 980,
            "rotation": 0,
            "scale": 1,
            "params": {
                "power": 0
            },
            "visualKind": "board"
        },
        {
            "id": "TITLE",
            "type": "text",
            "label": "SIM 01 — BC | distribuição DC",
            "x": 780,
            "y": 25,
            "rotation": 0,
            "scale": 1.3,
            "params": {}
        }
    ],
    "connections": [
        {
            "id": "C_1",
            "from": {
                "id": "DG2",
                "port": "out"
            },
            "to": {
                "id": "DJ_12",
                "port": "a"
            }
        },
        {
            "id": "C_2",
            "from": {
                "id": "DJ_12",
                "port": "b"
            },
            "to": {
                "id": "DGMS2",
                "port": "top"
            }
        },
        {
            "id": "C_3",
            "from": {
                "id": "DG1",
                "port": "out"
            },
            "to": {
                "id": "DJ_01",
                "port": "a"
            }
        },
        {
            "id": "C_4",
            "from": {
                "id": "DJ_01",
                "port": "b"
            },
            "to": {
                "id": "DGMS1",
                "port": "top"
            }
        },
        {
            "id": "C_5",
            "from": {
                "id": "DGMS2",
                "port": "a"
            },
            "to": {
                "id": "CPI2",
                "port": "inlet"
            }
        },
        {
            "id": "C_6",
            "from": {
                "id": "DGMS1",
                "port": "b"
            },
            "to": {
                "id": "CPI1",
                "port": "inlet"
            }
        },
        {
            "id": "C_7",
            "from": {
                "id": "DGMS2",
                "port": "a"
            },
            "to": {
                "id": "DJ_13",
                "port": "a"
            }
        },
        {
            "id": "C_8",
            "from": {
                "id": "DJ_13",
                "port": "b"
            },
            "to": {
                "id": "DCMS_E4",
                "port": "inlet"
            }
        },
        {
            "id": "C_9",
            "from": {
                "id": "DGMS2",
                "port": "b"
            },
            "to": {
                "id": "DJ_14",
                "port": "a"
            }
        },
        {
            "id": "C_10",
            "from": {
                "id": "DJ_14",
                "port": "b"
            },
            "to": {
                "id": "TIE",
                "port": "a"
            }
        },
        {
            "id": "C_11",
            "from": {
                "id": "TIE",
                "port": "b"
            },
            "to": {
                "id": "DJ_15",
                "port": "a"
            }
        },
        {
            "id": "C_12",
            "from": {
                "id": "DJ_15",
                "port": "b"
            },
            "to": {
                "id": "DGMS1",
                "port": "a"
            }
        },
        {
            "id": "C_13",
            "from": {
                "id": "DGMS1",
                "port": "b"
            },
            "to": {
                "id": "DJ_02",
                "port": "a"
            }
        },
        {
            "id": "C_14",
            "from": {
                "id": "DJ_02",
                "port": "b"
            },
            "to": {
                "id": "RESERVA",
                "port": "inlet"
            }
        },
        {
            "id": "C_15",
            "from": {
                "id": "DGMS1",
                "port": "bottom"
            },
            "to": {
                "id": "DJ_03",
                "port": "a"
            }
        },
        {
            "id": "C_16",
            "from": {
                "id": "DJ_03",
                "port": "b"
            },
            "to": {
                "id": "DJ_04",
                "port": "a"
            }
        },
        {
            "id": "C_17",
            "from": {
                "id": "DJ_04",
                "port": "b"
            },
            "to": {
                "id": "DCMS_E3",
                "port": "top"
            }
        },
        {
            "id": "C_18",
            "from": {
                "id": "QE200",
                "port": "inlet"
            },
            "to": {
                "id": "DJ_05",
                "port": "a"
            }
        },
        {
            "id": "C_19",
            "from": {
                "id": "DJ_05",
                "port": "b"
            },
            "to": {
                "id": "DCMS_E3",
                "port": "b"
            }
        },
        {
            "id": "C_20",
            "from": {
                "id": "DGE",
                "port": "out"
            },
            "to": {
                "id": "DJ_08",
                "port": "b"
            }
        },
        {
            "id": "C_21",
            "from": {
                "id": "DJ_08",
                "port": "a"
            },
            "to": {
                "id": "DCMS_E3",
                "port": "b"
            }
        },
        {
            "id": "C_22",
            "from": {
                "id": "RAMAL_A",
                "port": "b"
            },
            "to": {
                "id": "RAMAL_B",
                "port": "a"
            }
        },
        {
            "id": "C_23",
            "from": {
                "id": "RAMAL_B",
                "port": "b"
            },
            "to": {
                "id": "DCMS_E3",
                "port": "a"
            }
        },
        {
            "id": "C_24",
            "from": {
                "id": "DCMS_E3",
                "port": "b"
            },
            "to": {
                "id": "RAMAL_C",
                "port": "a"
            }
        },
        {
            "id": "C_25",
            "from": {
                "id": "RAMAL_C",
                "port": "b"
            },
            "to": {
                "id": "RAMAL_D",
                "port": "a"
            }
        },
        {
            "id": "C_26",
            "from": {
                "id": "RAMAL_A",
                "port": "bottom"
            },
            "to": {
                "id": "DJ_07",
                "port": "a"
            }
        },
        {
            "id": "C_27",
            "from": {
                "id": "DJ_07",
                "port": "b"
            },
            "to": {
                "id": "DCMS_NE3",
                "port": "top"
            }
        },
        {
            "id": "C_28",
            "from": {
                "id": "DCMS_NE3",
                "port": "bottom"
            },
            "to": {
                "id": "DJ_11",
                "port": "a"
            }
        },
        {
            "id": "C_29",
            "from": {
                "id": "DJ_11",
                "port": "b"
            },
            "to": {
                "id": "DCSS_NE3",
                "port": "inlet"
            }
        },
        {
            "id": "C_30",
            "from": {
                "id": "RAMAL_B",
                "port": "bottom"
            },
            "to": {
                "id": "DJ_09",
                "port": "a"
            }
        },
        {
            "id": "C_31",
            "from": {
                "id": "DJ_09",
                "port": "b"
            },
            "to": {
                "id": "DCAC1",
                "port": "inlet"
            }
        },
        {
            "id": "C_32",
            "from": {
                "id": "RAMAL_C",
                "port": "bottom"
            },
            "to": {
                "id": "DJ_10",
                "port": "a"
            }
        },
        {
            "id": "C_33",
            "from": {
                "id": "DJ_10",
                "port": "b"
            },
            "to": {
                "id": "DCAC2",
                "port": "inlet"
            }
        },
        {
            "id": "C_34",
            "from": {
                "id": "RAMAL_D",
                "port": "bottom"
            },
            "to": {
                "id": "DJ_06",
                "port": "a"
            }
        },
        {
            "id": "C_35",
            "from": {
                "id": "DJ_06",
                "port": "b"
            },
            "to": {
                "id": "DCMS1",
                "port": "inlet"
            }
        }
    ],
    "boards": [
        {
            "name": "DGMS2 · D202",
            "x": 50,
            "y": 155,
            "width": 420,
            "height": 412
        },
        {
            "name": "DGMS1 · D200",
            "x": 590,
            "y": 155,
            "width": 480,
            "height": 402
        },
        {
            "name": "DCMS E3",
            "x": 270,
            "y": 575,
            "width": 1180,
            "height": 342
        },
        {
            "name": "DCMS NE3",
            "x": 270,
            "y": 935,
            "width": 177,
            "height": 272
        }
    ]
};

module.exports = function () {
    return createModel(project, extension);
};
