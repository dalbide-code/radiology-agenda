import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Calendar, ArrowLeft, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { createPageUrl } from '@/utils';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isToday, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';

const DIAGNOSTICHE_COLORS = {
  TC: { header: 'bg-blue-500 text-white', cell: 'bg-blue-50' },
  RMN: { header: 'bg-purple-500 text-white', cell: 'bg-purple-50' },
  RX: { header: 'bg-green-500 text-white', cell: 'bg-green-50' },
  SENO: { header: 'bg-pink-500 text-white', cell: 'bg-pink-50' },
  ECO: { header: 'bg-amber-500 text-white', cell: 'bg-amber-50' },
  RIS: { header: 'bg-teal-500 text-white', cell: 'bg-teal-50' },
  CRD: { header: 'bg-red-500 text-white', cell: 'bg-red-50' },
  'TER.ANT.': { header: 'bg-indigo-500 text-white', cell: 'bg-indigo-50' },
  default: { header: 'bg-gray-500 text-white', cell: 'bg-gray-50' }
};

const getColorForDiagnostica = (d) => {
  return DIAGNOSTICHE_COLORS[d] || DIAGNOSTICHE_COLORS.default;
};

export default function VisualizzaTurni() {
  const [mese, setMese] = useState(String(new Date().getMonth() + 1).padStart(2, '0'));
  const [anno, setAnno] = useState(String(new Date().getFullYear()));
  const [turni, setTurni] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [user, setUser] = useState(null);
  const [filtroDiagnostica, setFiltroDiagnostica] = useState('tutte');

  useEffect(() => {
    const loadUser = async () => {
      const u = await base44.auth.me();
      setUser(u);
    };
    loadUser();
  }, []);

  useEffect(() => {
    loadTurni();
  }, [mese, anno]);

  const loadTurni = async () => {
    setLoading(true);
    const meseKey = `${anno}-${mese}`;
    const data = await base44.entities.Turno.filter({ mese: meseKey });
    setTurni(data);
    setLoading(false);
  };

  const handleDeleteTurni = async () => {
    if (!window.confirm(`Sei sicuro di voler eliminare tutti i turni di ${mesi.find(m => m.value === mese)?.label} ${anno}?`)) {
      return;
    }
    
    setDeleting(true);
    const ids = turni.map(t => t.id);
    
    // Elimina in parallelo a gruppi di 10
    const batchSize = 10;
    for (let i = 0; i < ids.length; i += batchSize) {
      const batch = ids.slice(i, i + batchSize);
      await Promise.all(batch.map(id => base44.entities.Turno.delete(id)));
    }
    
    toast.success(`${ids.length} turni eliminati`);
    setTurni([]);
    setDeleting(false);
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
  { value: '12', label: 'Dicembre' }];


  const anni = ['2024', '2025', '2026'];

  // Raggruppa turni per data
  const turniPerData = turni.reduce((acc, t) => {
    if (!acc[t.data]) acc[t.data] = [];
    acc[t.data].push(t);
    return acc;
  }, {});

  // Ottieni tutti i giorni del mese
  const date = new Date(parseInt(anno), parseInt(mese) - 1, 1);
  const giorniMese = eachDayOfInterval({
    start: startOfMonth(date),
    end: endOfMonth(date)
  });

  // Ottieni lista diagnostiche uniche
  const tutteDiagnostiche = [...new Set(turni.map((t) => t.diagnostica))].sort();
  
  // Filtra diagnostiche selezionate
  const diagnosticheFiltrate = filtroDiagnostica === 'tutte' 
    ? tutteDiagnostiche 
    : [filtroDiagnostica];
  
  // Per ogni diagnostica, verifica se ha turni mattina/pomeriggio
  const diagnosticheConFasce = diagnosticheFiltrate.map(d => {
    const hasMattina = turni.some(t => t.diagnostica === d && t.fascia === 'mattina');
    const hasPomeriggio = turni.some(t => t.diagnostica === d && t.fascia === 'pomeriggio');
    return { nome: d, mattina: hasMattina, pomeriggio: hasPomeriggio };
  });

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <Link to={createPageUrl('Home')} className="inline-flex items-center text-indigo-600 hover:text-indigo-700 mb-4">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Torna alla dashboard
        </Link>

        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600" />
                Turni Completi
              </CardTitle>
              <div className="flex gap-2 flex-wrap">
                <Select value={mese} onValueChange={setMese}>
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {mesi.map((m) =>
                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                    )}
                  </SelectContent>
                </Select>
                <Select value={anno} onValueChange={setAnno}>
                  <SelectTrigger className="w-24">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {anni.map((a) =>
                    <SelectItem key={a} value={a}>{a}</SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {tutteDiagnostiche.length > 0 && (
                  <Select value={filtroDiagnostica} onValueChange={setFiltroDiagnostica}>
                    <SelectTrigger className="w-36">
                      <SelectValue placeholder="Diagnostica" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tutte">Tutte</SelectItem>
                      {tutteDiagnostiche.map(d => (
                        <SelectItem key={d} value={d}>{d}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {user?.role === 'admin' && turni.length > 0 && (
                  <Button 
                    variant="destructive" 
                    size="sm"
                    onClick={handleDeleteTurni}
                    disabled={deleting}
                  >
                    {deleting ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Trash2 className="w-4 h-4 mr-1" />}
                    Elimina turni
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ?
            <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
              </div> :
            turni.length === 0 ?
            <div className="text-center py-12 text-gray-500">
                Nessun turno trovato per questo mese
              </div> :

            <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="sticky left-0 bg-white">Data</TableHead>
                      {diagnosticheConFasce.map((diag) => {
                        const colors = getColorForDiagnostica(diag.nome);
                        return (
                          <React.Fragment key={diag.nome}>
                            {diag.mattina && (
                              <TableHead className={`text-center ${colors.cell}`}>
                                <Badge className={colors.header}>{diag.nome} M</Badge>
                              </TableHead>
                            )}
                            {diag.pomeriggio && (
                              <TableHead className={`text-center ${colors.cell}`}>
                                <Badge className={colors.header}>{diag.nome} P</Badge>
                              </TableHead>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {giorniMese.map((giorno) => {
                    const dataStr = format(giorno, 'yyyy-MM-dd');
                    const turniGiorno = turniPerData[dataStr] || [];
                    const isOggi = isToday(giorno);

                    return (
                      <TableRow key={dataStr} className={isOggi ? 'bg-indigo-50' : ''}>
                          <TableCell className={`sticky left-0 font-medium ${isOggi ? 'bg-indigo-50' : 'bg-white'}`}>
                            <div className="flex items-center gap-2">
                              <span className="capitalize">
                                {format(giorno, 'EEE', { locale: it })}
                              </span>
                              <span>{format(giorno, 'd')}</span>
                              {isOggi && <Badge className="bg-indigo-600 text-white text-xs">Oggi</Badge>}
                            </div>
                          </TableCell>
                          {diagnosticheConFasce.map((diag) => {
                          const turnoMattina = turniGiorno.find((t) => t.diagnostica === diag.nome && t.fascia === 'mattina');
                          const turnoPomeriggio = turniGiorno.find((t) => t.diagnostica === diag.nome && t.fascia === 'pomeriggio');
                          const colors = getColorForDiagnostica(diag.nome);

                          return (
                            <React.Fragment key={diag.nome}>
                                {diag.mattina && (
                                  <TableCell className={`text-center ${colors.cell}`}>
                                    {turnoMattina ?
                                  <span className="font-mono text-sm uppercase">{turnoMattina.operatore_abbr}</span> :
                                  '-'}
                                  </TableCell>
                                )}
                                {diag.pomeriggio && (
                                  <TableCell className={`text-center ${colors.cell}`}>
                                    {turnoPomeriggio ?
                                  <span className="font-mono text-sm uppercase">{turnoPomeriggio.operatore_abbr}</span> :
                                  '-'}
                                  </TableCell>
                                )}
                              </React.Fragment>);

                        })}
                        </TableRow>);

                  })}
                  </TableBody>
                </Table>
              </div>
            }
          </CardContent>
        </Card>
      </div>
    </div>);

}