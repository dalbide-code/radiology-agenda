import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2, Clock, Stethoscope, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';

export default function CambioTurnoForm({ turno, user, onClose }) {
  const [tipo, setTipo] = useState('orario');
  const [nuovaFascia, setNuovaFascia] = useState(turno.fascia === 'mattina' ? 'pomeriggio' : 'mattina');
  const [nuovaDiagnostica, setNuovaDiagnostica] = useState('');
  const [messaggio, setMessaggio] = useState('');
  const [loading, setLoading] = useState(false);

  const diagnosticheUtente = user.diagnostiche || [];
  const diagnosticheDisponibili = diagnosticheUtente.filter(d => d !== turno.diagnostica);

  const handleSubmit = async () => {
    setLoading(true);

    // Crea la richiesta di cambio
    const richiesta = {
      richiedente_email: user.email,
      tipo,
      turno_originale_id: turno.id,
      turno_originale_data: turno.data,
      turno_originale_fascia: turno.fascia,
      turno_originale_diagnostica: turno.diagnostica,
      stato: 'in_attesa',
      messaggio
    };

    if (tipo === 'orario' || tipo === 'entrambi') {
      richiesta.nuova_fascia = nuovaFascia;
    }

    if (tipo === 'diagnostica' || tipo === 'entrambi') {
      richiesta.nuova_diagnostica = nuovaDiagnostica;
    }

    // Trova l'operatore coinvolto nel cambio
    let operatoreDestinatario = null;
    if (tipo === 'orario') {
      // Cerca chi ha il turno nella fascia opposta per la stessa diagnostica e data
      const turniGiorno = await base44.entities.Turno.filter({
        data: turno.data,
        diagnostica: turno.diagnostica,
        fascia: nuovaFascia
      });
      if (turniGiorno.length > 0) {
        richiesta.destinatario_email = turniGiorno[0].operatore_email;
        operatoreDestinatario = turniGiorno[0].operatore_abbr;
      }
    } else if (tipo === 'diagnostica') {
      // Cerca chi ha il turno per la nuova diagnostica nella stessa fascia e data
      const turniGiorno = await base44.entities.Turno.filter({
        data: turno.data,
        diagnostica: nuovaDiagnostica,
        fascia: turno.fascia
      });
      if (turniGiorno.length > 0) {
        richiesta.destinatario_email = turniGiorno[0].operatore_email;
        operatoreDestinatario = turniGiorno[0].operatore_abbr;
      }
    }

    await base44.entities.RichiestaCambio.create(richiesta);

    // Crea messaggio di notifica
    if (richiesta.destinatario_email) {
      await base44.entities.Messaggio.create({
        da_email: user.email,
        a_email: richiesta.destinatario_email,
        oggetto: 'Richiesta cambio turno',
        testo: `${user.full_name || user.abbr} ha richiesto un cambio turno per il ${format(parseISO(turno.data), 'd MMMM', { locale: it })}. ${messaggio}`,
        tipo: 'richiesta_cambio',
        letto: false
      });
    }

    toast.success('Richiesta inviata con successo!');
    setLoading(false);
    onClose();
  };

  return (
    <div className="space-y-6 pt-2">
      {/* Info turno attuale */}
      <div className="bg-gray-50 p-4 rounded-lg">
        <p className="text-sm text-gray-500 mb-2">Turno selezionato:</p>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className="font-medium">
            {format(parseISO(turno.data), 'd MMMM yyyy', { locale: it })}
          </Badge>
          <Badge className="bg-indigo-100 text-indigo-800">{turno.diagnostica}</Badge>
          <Badge variant="secondary" className="capitalize">{turno.fascia}</Badge>
        </div>
      </div>

      {/* Tipo di cambio */}
      <div>
        <Label className="text-base font-medium">Tipo di cambio</Label>
        <RadioGroup value={tipo} onValueChange={setTipo} className="mt-3 space-y-3">
          <div className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
            <RadioGroupItem value="orario" id="orario" className="mt-1" />
            <div>
              <label htmlFor="orario" className="font-medium cursor-pointer flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600" />
                Cambio Orario
              </label>
              <p className="text-sm text-gray-500">Stessa diagnostica, cambio mattina ↔ pomeriggio</p>
            </div>
          </div>
          <div className={`flex items-start space-x-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer ${diagnosticheDisponibili.length === 0 ? 'opacity-50' : ''}`}>
            <RadioGroupItem value="diagnostica" id="diagnostica" className="mt-1" disabled={diagnosticheDisponibili.length === 0} />
            <div>
              <label htmlFor="diagnostica" className="font-medium cursor-pointer flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-green-600" />
                Cambio Diagnostica
              </label>
              <p className="text-sm text-gray-500">Stesso turno, cambia solo la diagnostica</p>
            </div>
          </div>
          <div className={`flex items-start space-x-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer ${diagnosticheDisponibili.length === 0 ? 'opacity-50' : ''}`}>
            <RadioGroupItem value="entrambi" id="entrambi" className="mt-1" disabled={diagnosticheDisponibili.length === 0} />
            <div>
              <label htmlFor="entrambi" className="font-medium cursor-pointer flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-purple-600" />
                Cambio Entrambi
              </label>
              <p className="text-sm text-gray-500">Cambia sia turno che diagnostica</p>
            </div>
          </div>
        </RadioGroup>
      </div>

      {/* Selezione nuova fascia */}
      {(tipo === 'orario' || tipo === 'entrambi') && (
        <div>
          <Label>Nuova fascia oraria</Label>
          <Select value={nuovaFascia} onValueChange={setNuovaFascia}>
            <SelectTrigger className="mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mattina">Mattina</SelectItem>
              <SelectItem value="pomeriggio">Pomeriggio</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Selezione nuova diagnostica */}
      {(tipo === 'diagnostica' || tipo === 'entrambi') && (
        <div>
          <Label>Nuova diagnostica</Label>
          {diagnosticheDisponibili.length === 0 ? (
            <p className="text-sm text-gray-500 mt-1">
              Non hai altre diagnostiche abilitate
            </p>
          ) : (
            <Select value={nuovaDiagnostica} onValueChange={setNuovaDiagnostica}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Seleziona diagnostica" />
              </SelectTrigger>
              <SelectContent>
                {diagnosticheDisponibili.map(d => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      )}

      {/* Messaggio opzionale */}
      <div>
        <Label>Messaggio (opzionale)</Label>
        <Textarea
          value={messaggio}
          onChange={(e) => setMessaggio(e.target.value)}
          placeholder="Aggiungi una nota alla richiesta..."
          className="mt-1"
        />
      </div>

      {/* Pulsanti */}
      <div className="flex gap-3">
        <Button variant="outline" onClick={onClose} className="flex-1">
          Annulla
        </Button>
        <Button 
          onClick={handleSubmit} 
          className="flex-1 bg-indigo-600 hover:bg-indigo-700"
          disabled={loading || ((tipo === 'diagnostica' || tipo === 'entrambi') && !nuovaDiagnostica)}
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
          Invia Richiesta
        </Button>
      </div>
    </div>
  );
}