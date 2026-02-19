import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MessageSquare, ArrowLeft, Loader2, Check, X, Mail, MailOpen, Send, Inbox } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from '@/utils';
import { format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import { toast } from "sonner";

export default function Messaggi() {
  const [user, setUser] = useState(null);
  const [messaggi, setMessaggi] = useState([]);
  const [richieste, setRichieste] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const u = await base44.auth.me();
    setUser(u);

    // Carica messaggi ricevuti e inviati
    const ricevuti = await base44.entities.Messaggio.filter({ a_email: u.email }, '-created_date');
    const inviati = await base44.entities.Messaggio.filter({ da_email: u.email }, '-created_date');
    setMessaggi([...ricevuti, ...inviati].sort((a, b) => new Date(b.created_date) - new Date(a.created_date)));

    // Carica richieste cambio dove l'utente è destinatario
    const richiesteRicevute = await base44.entities.RichiestaCambio.filter({ 
      destinatario_email: u.email,
      stato: 'in_attesa'
    });
    setRichieste(richiesteRicevute);

    setLoading(false);
  };

  const handleRispostaRichiesta = async (richiesta, risposta) => {
    await base44.entities.RichiestaCambio.update(richiesta.id, { stato: risposta });

    // Notifica al richiedente
    await base44.entities.Messaggio.create({
      da_email: user.email,
      a_email: richiesta.richiedente_email,
      oggetto: `Richiesta cambio ${risposta}`,
      testo: `La tua richiesta di cambio turno del ${format(parseISO(richiesta.turno_originale_data), 'd MMMM', { locale: it })} è stata ${risposta === 'accettato' ? 'accettata' : 'rifiutata'}.`,
      tipo: 'risposta',
      letto: false
    });

    if (risposta === 'accettato') {
      // Notifica anche all'admin
      const admins = await base44.entities.User.filter({ role: 'admin' });
      for (const admin of admins) {
        await base44.entities.Messaggio.create({
          da_email: 'sistema',
          a_email: admin.email,
          oggetto: 'Richiesta cambio da confermare',
          testo: `Una richiesta di cambio turno è stata accettata e richiede la tua conferma.`,
          tipo: 'notifica_admin',
          richiesta_id: richiesta.id,
          letto: false
        });
      }
    }

    toast.success(risposta === 'accettato' ? 'Richiesta accettata!' : 'Richiesta rifiutata');
    loadData();
  };

  const markAsRead = async (messaggio) => {
    if (!messaggio.letto && messaggio.a_email === user.email) {
      await base44.entities.Messaggio.update(messaggio.id, { letto: true });
      loadData();
    }
  };

  const messaggiRicevuti = messaggi.filter(m => m.a_email === user?.email);
  const messaggiInviati = messaggi.filter(m => m.da_email === user?.email);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        <Link to={createPageUrl('Home')} className="inline-flex items-center text-indigo-600 hover:text-indigo-700 mb-4">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Torna alla dashboard
        </Link>

        {/* Richieste in attesa di risposta */}
        {richieste.length > 0 && (
          <Card className="mb-6 border-l-4 border-l-amber-400">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-amber-600" />
                Richieste di Cambio da Rispondere ({richieste.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {richieste.map(r => (
                <div key={r.id} className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <p className="font-medium text-gray-800">
                        Richiesta da {r.richiedente_email}
                      </p>
                      <p className="text-sm text-gray-600">
                        Turno: {format(parseISO(r.turno_originale_data), 'd MMMM yyyy', { locale: it })} - {r.turno_originale_diagnostica} ({r.turno_originale_fascia})
                      </p>
                      <p className="text-sm text-gray-600 capitalize">
                        Tipo: {r.tipo}
                        {r.nuova_fascia && ` → ${r.nuova_fascia}`}
                        {r.nuova_diagnostica && ` → ${r.nuova_diagnostica}`}
                      </p>
                      {r.messaggio && <p className="text-sm text-gray-500 mt-1 italic">"{r.messaggio}"</p>}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      className="bg-green-600 hover:bg-green-700"
                      onClick={() => handleRispostaRichiesta(r, 'accettato')}
                    >
                      <Check className="w-4 h-4 mr-1" />
                      Accetta
                    </Button>
                    <Button 
                      size="sm" 
                      variant="destructive"
                      onClick={() => handleRispostaRichiesta(r, 'rifiutato')}
                    >
                      <X className="w-4 h-4 mr-1" />
                      Rifiuta
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-green-600" />
              Messaggi
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="ricevuti">
              <TabsList className="grid w-full grid-cols-2 mb-4">
                <TabsTrigger value="ricevuti" className="flex items-center gap-2">
                  <Inbox className="w-4 h-4" />
                  Ricevuti ({messaggiRicevuti.length})
                </TabsTrigger>
                <TabsTrigger value="inviati" className="flex items-center gap-2">
                  <Send className="w-4 h-4" />
                  Inviati ({messaggiInviati.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="ricevuti" className="space-y-3">
                {messaggiRicevuti.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">Nessun messaggio ricevuto</p>
                ) : (
                  messaggiRicevuti.map(m => (
                    <div 
                      key={m.id} 
                      className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                        m.letto ? 'bg-white border-gray-200' : 'bg-blue-50 border-blue-200'
                      }`}
                      onClick={() => markAsRead(m)}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          {m.letto ? (
                            <MailOpen className="w-5 h-5 text-gray-400 mt-0.5" />
                          ) : (
                            <Mail className="w-5 h-5 text-blue-600 mt-0.5" />
                          )}
                          <div>
                            <p className="font-medium text-gray-800">{m.oggetto || 'Senza oggetto'}</p>
                            <p className="text-sm text-gray-600">Da: {m.da_email}</p>
                            <p className="text-sm text-gray-500 mt-1">{m.testo}</p>
                          </div>
                        </div>
                        <span className="text-xs text-gray-400 whitespace-nowrap">
                          {format(parseISO(m.created_date), 'd/M HH:mm')}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </TabsContent>

              <TabsContent value="inviati" className="space-y-3">
                {messaggiInviati.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">Nessun messaggio inviato</p>
                ) : (
                  messaggiInviati.map(m => (
                    <div key={m.id} className="p-4 rounded-lg border bg-white border-gray-200">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <Send className="w-5 h-5 text-gray-400 mt-0.5" />
                          <div>
                            <p className="font-medium text-gray-800">{m.oggetto || 'Senza oggetto'}</p>
                            <p className="text-sm text-gray-600">A: {m.a_email}</p>
                            <p className="text-sm text-gray-500 mt-1">{m.testo}</p>
                          </div>
                        </div>
                        <span className="text-xs text-gray-400 whitespace-nowrap">
                          {format(parseISO(m.created_date), 'd/M HH:mm')}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}