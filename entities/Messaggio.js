{
  "name": "Messaggio",
  "type": "object",
  "properties": {
    "da_email": {
      "type": "string"
    },
    "a_email": {
      "type": "string"
    },
    "oggetto": {
      "type": "string"
    },
    "testo": {
      "type": "string"
    },
    "letto": {
      "type": "boolean",
      "default": false
    },
    "tipo": {
      "type": "string",
      "enum": [
        "richiesta_cambio",
        "risposta",
        "notifica_admin",
        "promemoria"
      ],
      "default": "notifica_admin"
    },
    "richiesta_id": {
      "type": "string",
      "description": "ID della richiesta cambio collegata"
    }
  },
  "required": [
    "da_email",
    "a_email",
    "testo"
  ]
}