{
  "name": "Operatore",
  "type": "object",
  "properties": {
    "nome": {
      "type": "string",
      "description": "Nome completo dell'operatore"
    },
    "abbr": {
      "type": "string",
      "description": "Abbreviazione dell'operatore nei turni"
    },
    "email": {
      "type": "string",
      "description": "Email dell'operatore"
    },
    "diagnostiche": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "Diagnostiche abilitate"
    },
    "ruolo": {
      "type": "string",
      "enum": [
        "admin",
        "user"
      ],
      "default": "user"
    },
    "email_confermata": {
      "type": "boolean",
      "default": false
    },
    "attivo": {
      "type": "boolean",
      "default": true
    }
  },
  "required": [
    "nome",
    "abbr"
  ]
}