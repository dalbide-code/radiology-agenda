import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { User, ArrowLeft, Loader2, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from '@/utils';
import { format, isToday, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import CambioTurnoForm from '@/components/CambioTurnoForm';

const DIAGNOSTICHE_COLORS = {
  TC: 'bg-blue-100 text-blue-800 border-blue-200',
  RMN: 'bg-purple-100 text-purple-800 border-purple-200',
  RX: 'bg-green-100 text-green-800 border-green-200',
  SENO: 'bg-pink-100 text-pink-800 border-pink-200',
  ECO: 'bg-amber-100 text-amber-800 border-amber-200'
};

export default function TurniPersonali() {
  const [user, setUser] = useState(null);
  const [mese, setMese] = useState(String(new Date().getMonth() + 1).padStart(2, '0'));
  const [anno, setAnno] = useState(String(new Date().getFullYear()));
  const [turni, setTurni] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTurno, setSelectedTurno] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (user?.abbr) {
      loadTurni();
    }
  }, [mese, anno, user]);

  const loadUser = async () => {
    const u = await base44.auth.me();
    setUser(u);
  };

  const loadTurni = async () => {
    setLoading(true);
    const meseKey = `${anno}-${mese}`;
    // Recupera tutti i turni del mese e filtra case-insensitive lato client
    const allTurni = await base44.entities.Turno.filter({ mese: meseKey }, 'data');
    const abbrUpper = user.abbr.toUpperCase();
    const filtered = allTurni.filter(t => t.operatore_abbr?.toUpperCase() === abbrUpper);
    setTurni(filtered);
    setLoading(false);
  };

  const handleTurnoClick = (turno) => {
    setSelectedTurno(turno);
    setDialogOpen(true);
  };

  const mesi = [
    { value: '01', label: 'Gennaio' },
    { value: '02', label: 'Febbraio' },
    { value: '03', label: 'Marzo' },
    { value: '04', label: 'Aprile' },
    { value: '05', label: 'Maggio' },
    { value: '06', label: 'Giugno' },
    { value: '07', label: 'Luglio' },
    { value: '08', label: 'Agosto' },
    { value: '09', label: 'Settembre' },
    { value: '10', label: 'Ottobre' },
    { value: '11', label: 'Novembre' },
    { value: '12', label: 'Dicembre' }
  ];

  const anni = ['2024', '2025', '2026'];

  if (!user) {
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

        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5 text-blue-600" />
                  I Miei Turni
                </CardTitle>
                <p className="text-sm text-gray-500 mt-1">
                  Operatore: <span className="font-mono font-medium uppercase">{user.abbr || 'N/D'}</span>
                </p>
              </div>
              <div className="flex gap-2">
                <Select value={mese} onValueChange={setMese}>
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {mesi.map(m => (
                      <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={anno} onValueChange={setAnno}>
                  <SelectTrigger className="w-24">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {anni.map(a => (
                      <SelectItem key={a} value={a}>{a}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {!user.abbr ? (
              <div className="text-center py-12 text-gray-500">
                <p>Abbreviazione non impostata.</p>
                <p className="text-sm">Contatta l'amministratore per configurare il tuo profilo.</p>
              </div>
            ) : loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
              </div>
            ) : turni.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                Nessun turno trovato per questo mese
              </div>
            ) : (
              <div className="space-y-3">
                {turni.map(turno => {
                  const dataObj = parseISO(turno.data);
                  const oggi = isToday(dataObj);

                  return (
                    <div
                      key={turno.id}
                      onClick={() => handleTurnoClick(turno)}
                      className={`p-4 rounded-lg border-2 cursor-pointer transition-all hover:shadow-md ${
                        oggi ? 'border-indigo-400 bg-indigo-50' : 'border-gray-200 hover:border-indigo-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`text-center ${oggi ? 'text-indigo-600' : 'text-gray-600'}`}>
                            <div className="text-2xl font-bold">{format(dataObj, 'd')}</div>
                            <div className="text-xs uppercase">{format(dataObj, 'EEE', { locale: it })}</div>
                          </div>
                          <div>
                            <Badge className={`${DIAGNOSTICHE_COLORS[turno.diagnostica] || 'bg-gray-100'} border`}>
                              {turno.diagnostica}
                            </Badge>
                            <Badge variant="outline" className="ml-2 capitalize">
                              {turno.fascia}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {oggi && <Badge className="bg-indigo-600 text-white">Oggi</Badge>}
                          <RefreshCw className="w-4 h-4 text-gray-400" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <p className="text-center text-sm text-gray-400 mt-6">
              Clicca su un turno per richiedere un cambio
            </p>
          </CardContent>
        </Card>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Richiedi Cambio Turno</DialogTitle>
          </DialogHeader>
          {selectedTurno && (
            <CambioTurnoForm 
              turno={selectedTurno} 
              user={user}
              onClose={() => setDialogOpen(false)} 
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}