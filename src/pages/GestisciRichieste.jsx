import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ClipboardList, ArrowLeft, Loader2, Check, X, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from '@/utils';
import { format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import { toast } from "sonner";

export default function GestisciRichieste() {
  const [richieste, setRichieste] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRichieste();
  }, []);

  const loadRichieste = async () => {
    const data = await base44.entities.RichiestaCambio.list('-created_date');
    setRichieste(data);
    setLoading(false);
  };

  const handleConferma = async (richiesta, decisione) => {
    if (decisione === 'approvato_admin') {
      // Applica il cambio turno
      const turno = await base44.entities.Turno.filter({ id: richiesta.turno_originale_id });
      
      if (turno.length > 0) {
        const updates = {};
        if (richiesta.nuova_fascia) updates.fascia = richiesta.nuova_fascia;
        if (richiesta.nuova_diagnostica) updates.diagnostica = richiesta.nuova_diagnostica;
        
        await base44.entities.Turno.update(turno[0].id, updates);
      }
    }

    await base44.entities.RichiestaCambio.update(richiesta.id, { stato: decisione });

    // Notifica al richiedente
    await base44.entities.Messaggio.create({
      da_email: 'admin',
      a_email: richiesta.richiedente_email,
      oggetto: decisione === 'approvato_admin' ? 'Cambio turno approvato!' : 'Cambio turno rifiutato',
      testo: decisione === 'approvato_admin' 
        ? 'Il tuo cambio turno è stato approvato dall\'amministratore.' 
        : 'Il tuo cambio turno è stato rifiutato dall\'amministratore.',
      tipo: 'notifica_admin',
      letto: false
    });

    toast.success(decisione === 'approvato_admin' ? 'Richiesta approvata!' : 'Richiesta rifiutata');
    loadRichieste();
  };

  const getStatoBadge = (stato) => {
    const config = {
      in_attesa: { color: 'bg-yellow-100 text-yellow-800', label: 'In attesa utente' },
      accettato: { color: 'bg-blue-100 text-blue-800', label: 'Da confermare' },
      rifiutato: { color: 'bg-red-100 text-red-800', label: 'Rifiutato da utente' },
      approvato_admin: { color: 'bg-green-100 text-green-800', label: 'Approvato' },
      rifiutato_admin: { color: 'bg-red-100 text-red-800', label: 'Rifiutato admin' }
    };
    const c = config[stato] || { color: 'bg-gray-100', label: stato };
    return <Badge className={c.color}>{c.label}</Badge>;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  const richiesteAccettate = richieste.filter(r => r.stato === 'accettato');
  const altreRichieste = richieste.filter(r => r.stato !== 'accettato');

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <Link to={createPageUrl('Home')} className="inline-flex items-center text-indigo-600 hover:text-indigo-700 mb-4">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Torna alla dashboard
        </Link>

        {/* Richieste da confermare */}
        {richiesteAccettate.length > 0 && (
          <Card className="mb-6 border-l-4 border-l-blue-400">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-blue-600" />
                Da Confermare ({richiesteAccettate.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {richiesteAccettate.map(r => (
                <div key={r.id} className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                    <div>
                      <p className="font-medium text-gray-800">
                        Richiesta di: {r.richiedente_email}
                      </p>
                      <p className="text-sm text-gray-600">
                        Turno: {format(parseISO(r.turno_originale_data), 'd MMMM yyyy', { locale: it })} - {r.turno_originale_diagnostica} ({r.turno_originale_fascia})
                      </p>
                      <p className="text-sm text-gray-600 capitalize">
                        Tipo: {r.tipo}
                        {r.nuova_fascia && ` → ${r.nuova_fascia}`}
                        {r.nuova_diagnostica && ` → ${r.nuova_diagnostica}`}
                      </p>
                      {r.destinatario_email && (
                        <p className="text-sm text-gray-500">
                          Scambio con: {r.destinatario_email}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => handleConferma(r, 'approvato_admin')}
                      >
                        <Check className="w-4 h-4 mr-1" />
                        Approva
                      </Button>
                      <Button 
                        size="sm" 
                        variant="destructive"
                        onClick={() => handleConferma(r, 'rifiutato_admin')}
                      >
                        <X className="w-4 h-4 mr-1" />
                        Rifiuta
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Storico richieste */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-purple-600" />
              Storico Richieste
            </CardTitle>
          </CardHeader>
          <CardContent>
            {altreRichieste.length === 0 ? (
              <p className="text-center text-gray-500 py-8">Nessuna richiesta</p>
            ) : (
              <div className="space-y-3">
                {altreRichieste.map(r => (
                  <div key={r.id} className="p-4 rounded-lg border bg-white">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-800">
                          {r.richiedente_email}
                        </p>
                        <p className="text-sm text-gray-600">
                          {format(parseISO(r.turno_originale_data), 'd MMMM yyyy', { locale: it })} - {r.turno_originale_diagnostica} ({r.turno_originale_fascia})
                        </p>
                        <p className="text-sm text-gray-500 capitalize mt-1">
                          Tipo: {r.tipo}
                        </p>
                      </div>
                      <div className="text-right">
                        {getStatoBadge(r.stato)}
                        <p className="text-xs text-gray-400 mt-1">
                          {format(parseISO(r.created_date), 'd/M/yy HH:mm')}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}