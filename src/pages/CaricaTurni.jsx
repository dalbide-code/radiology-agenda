import React, { useState, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, FileSpreadsheet, ArrowLeft, Loader2, CheckCircle, AlertCircle, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from '@/utils';
import { toast } from "sonner";
import * as XLSX from 'xlsx';

export default function CaricaTurni() {
  const [file, setFile] = useState(null);
  const [mese, setMese] = useState(String(new Date().getMonth() + 1).padStart(2, '0'));
  const [anno, setAnno] = useState(String(new Date().getFullYear()));
  const [tipoTurno, setTipoTurno] = useState('diurno');
  const [modalitaUpload, setModalitaUpload] = useState('sostituisci'); // 'sostituisci' o 'revisione'
  const [turniEsistenti, setTurniEsistenti] = useState(false);
  const [revisioneAttuale, setRevisioneAttuale] = useState(1);
  const [loading, setLoading] = useState(false);
  const [checkingExisting, setCheckingExisting] = useState(false);
  const [result, setResult] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [existingCount, setExistingCount] = useState(0);

  const checkTurniEsistenti = async () => {
    setCheckingExisting(true);
    const meseKey = `${anno}-${mese}`;
    const existing = await base44.entities.Turno.filter({ mese: meseKey, tipo_turno: tipoTurno });
    setExistingCount(existing.length);
    if (existing.length > 0) {
      setTurniEsistenti(true);
      const maxRevisione = Math.max(...existing.map(t => t.revisione || 1));
      setRevisioneAttuale(maxRevisione);
    } else {
      setTurniEsistenti(false);
      setRevisioneAttuale(1);
    }
    setCheckingExisting(false);
  };

  const handleDeleteTurni = async () => {
    const meseKey = `${anno}-${mese}`;
    const meseLabel = mesi.find(m => m.value === mese)?.label;
    if (!window.confirm(`Sei sicuro di voler eliminare tutti i turni ${tipoTurno === 'diurno' ? 'diurni' : 'di guardia'} di ${meseLabel} ${anno}?`)) {
      return;
    }
    
    setDeleting(true);
    const turniDaEliminare = await base44.entities.Turno.filter({ mese: meseKey, tipo_turno: tipoTurno });
    const ids = turniDaEliminare.map(t => t.id);
    
    // Elimina in parallelo a gruppi di 10
    const batchSize = 10;
    for (let i = 0; i < ids.length; i += batchSize) {
      const batch = ids.slice(i, i + batchSize);
      await Promise.all(batch.map(id => base44.entities.Turno.delete(id)));
    }
    
    toast.success(`${ids.length} turni eliminati`);
    setTurniEsistenti(false);
    setExistingCount(0);
    setDeleting(false);
  };

  React.useEffect(() => {
    checkTurniEsistenti();
  }, [mese, anno, tipoTurno]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && (droppedFile.name.endsWith('.xlsx') || droppedFile.name.endsWith('.xls'))) {
      setFile(droppedFile);
    } else {
      toast.error('Seleziona un file Excel (.xlsx o .xls)');
    }
  }, []);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
    }
  };

  const processExcel = async () => {
    if (!file) {
      toast.error('Seleziona un file');
      return;
    }

    setLoading(true);
    setResult(null);

    const reader = new FileReader();
    reader.onload = async (e) => {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 });

      // Il formato del file ha:
      // Riga 0: Nomi diagnostiche (FEB. 26, col_1, CRD, RIS, RX, ...) + fasce orarie (14-20, 8-14, etc.)
      // Riga 1+: Dati (giorno, giorno settimana, operatori...)
      
      const headerRow = jsonData[0];
      const turniToCreate = [];
      const meseKey = `${anno}-${mese}`;

      // Gestisci turni esistenti in base alla modalità
      let nuovaRevisione = 1;
      
      if (turniEsistenti) {
        if (modalitaUpload === 'revisione') {
          nuovaRevisione = revisioneAttuale + 1;
        }
        
        // Elimina turni esistenti - recupera tutti gli ID prima
        const existingTurni = await base44.entities.Turno.filter({ mese: meseKey, tipo_turno: tipoTurno });
        
        if (existingTurni.length > 0) {
          // Elimina in parallelo a gruppi di 10
          const ids = existingTurni.map(t => t.id);
          const batchSize = 10;
          for (let i = 0; i < ids.length; i += batchSize) {
            const batch = ids.slice(i, i + batchSize);
            await Promise.all(batch.map(id => base44.entities.Turno.delete(id)));
          }
        }
      }

      // Mappa colonne: analizza l'header per capire diagnostica e fascia per ogni colonna
      // Il formato ha: colonna diagnostica seguita da colonna con fascia oraria (es. "14-20", "8-14")
      const colonneMap = [];
      let currentDiagnostica = '';
      
      for (let c = 0; c < headerRow.length; c++) {
        const headerValue = headerRow[c] ? String(headerRow[c]).trim() : '';
        
        // Salta colonne iniziali (data, giorno settimana)
        if (c < 2) {
          colonneMap[c] = null;
          continue;
        }
        
        // Controlla se è una fascia oraria
        const isFascia = headerValue.includes('8-14') || headerValue.includes('14-20') || 
                         headerValue.includes('8-') || headerValue.includes('-14') || 
                         headerValue.includes('-20');
        
        if (isFascia) {
          // È una colonna con fascia oraria, usa la diagnostica corrente
          let fascia = 'mattina';
          if (headerValue.includes('14-20') || headerValue.includes('-20')) {
            fascia = 'pomeriggio';
          }
          colonneMap[c] = { diagnostica: currentDiagnostica, fascia };
        } else if (headerValue && !headerValue.startsWith('col_')) {
          // È un nome di diagnostica
          currentDiagnostica = headerValue.toUpperCase()
            .replace(/\s*\/\s*/g, '/') // Normalizza spazi attorno a /
            .replace('TER. ANT.', 'TER.ANT.')
            .replace('TER.ANT.', 'TER.ANT.');
          
          // La colonna con il nome diagnostica spesso contiene anche dati della mattina
          colonneMap[c] = { diagnostica: currentDiagnostica, fascia: 'mattina' };
        } else {
          // Colonna senza intestazione chiara, assume che sia parte della diagnostica corrente
          colonneMap[c] = currentDiagnostica ? { diagnostica: currentDiagnostica, fascia: 'pomeriggio' } : null;
        }
      }

      // Processa ogni riga di dati (partendo dalla riga 1)
      for (let r = 1; r < jsonData.length; r++) {
        const row = jsonData[r];
        if (!row || row.length === 0) continue;
        
        const giornoCella = row[0];
        if (!giornoCella) continue;
        
        // Estrai il numero del giorno
        let dayNum;
        if (typeof giornoCella === 'number') {
          if (giornoCella > 31) {
            const excelDate = XLSX.SSF.parse_date_code(giornoCella);
            dayNum = excelDate.d;
          } else {
            dayNum = giornoCella;
          }
        } else {
          const match = String(giornoCella).match(/(\d+)/);
          if (match) {
            dayNum = parseInt(match[1]);
          } else {
            continue;
          }
        }
        
        if (!dayNum || dayNum < 1 || dayNum > 31) continue;
        
        const dataStr = `${anno}-${mese}-${String(dayNum).padStart(2, '0')}`;

        // Processa ogni colonna (salta colonna 0 = giorno, colonna 1 = giorno settimana)
        for (let c = 2; c < row.length; c++) {
          const cell = row[c];
          if (!cell) continue;
          
          const cellValue = String(cell).trim().toUpperCase();
          if (!cellValue) continue;
          
          const colInfo = colonneMap[c];
          if (!colInfo || !colInfo.diagnostica) continue;

          // Salta colonne non rilevanti (GUARD, SMON, RECUPERO, FERIE, permessi, med, nuc, etc.)
          const skipDiagnostiche = ['GUARD', 'SMON', 'RECUPERO FESTIVO', 'FERIE/RECUPERO BIOLOGICO', 
                                     'FERIE', 'RECUPERO', 'PERMESSI', 'MED', 'NUC'];
          if (skipDiagnostiche.some(skip => colInfo.diagnostica.includes(skip))) {
            continue;
          }

          turniToCreate.push({
            data: dataStr,
            fascia: colInfo.fascia,
            diagnostica: colInfo.diagnostica,
            operatore_abbr: cellValue,
            mese: meseKey,
            tipo_turno: tipoTurno,
            revisione: nuovaRevisione
          });
        }
      }

      // Crea i turni in batch più grandi senza pause
      if (turniToCreate.length > 0) {
        const batchSize = 50;
        for (let i = 0; i < turniToCreate.length; i += batchSize) {
          const batch = turniToCreate.slice(i, i + batchSize);
          await base44.entities.Turno.bulkCreate(batch);
        }
      }

      setResult({
        success: true,
        count: turniToCreate.length
      });
      toast.success(`${turniToCreate.length} turni caricati con successo!`);
      setLoading(false);
    };

    reader.readAsArrayBuffer(file);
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

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <Link to={createPageUrl('Home')} className="inline-flex items-center text-indigo-600 hover:text-indigo-700 mb-4">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Torna alla dashboard
        </Link>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5 text-green-600" />
              Carica Turni
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Mese</Label>
                <Select value={mese} onValueChange={setMese}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {mesi.map(m => (
                      <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Anno</Label>
                <Select value={anno} onValueChange={setAnno}>
                  <SelectTrigger>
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

            <div>
              <Label>Tipo Turno</Label>
              <Select value={tipoTurno} onValueChange={setTipoTurno}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="diurno">🌞 Turni Diurni</SelectItem>
                  <SelectItem value="guardia">🌙 Guardia / Reperibilità</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {turniEsistenti && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <div className="flex justify-between items-start mb-3">
                  <p className="text-amber-800 font-medium">
                    ⚠️ Esistono già {existingCount} turni {tipoTurno === 'diurno' ? 'diurni' : 'di guardia'} per questo mese (Rev. {revisioneAttuale})
                  </p>
                  <Button 
                    variant="destructive" 
                    size="sm"
                    onClick={handleDeleteTurni}
                    disabled={deleting}
                  >
                    {deleting ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Trash2 className="w-4 h-4 mr-1" />}
                    Elimina
                  </Button>
                </div>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="modalita"
                      value="sostituisci"
                      checked={modalitaUpload === 'sostituisci'}
                      onChange={(e) => setModalitaUpload(e.target.value)}
                      className="w-4 h-4 text-indigo-600"
                    />
                    <span className="text-sm text-amber-700">
                      <strong>Sostituisci</strong> - Elimina i turni esistenti e carica i nuovi
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="modalita"
                      value="revisione"
                      checked={modalitaUpload === 'revisione'}
                      onChange={(e) => setModalitaUpload(e.target.value)}
                      className="w-4 h-4 text-indigo-600"
                    />
                    <span className="text-sm text-amber-700">
                      <strong>Nuova revisione (Rev. {revisioneAttuale + 1})</strong> - Carica come aggiornamento
                    </span>
                  </label>
                </div>
              </div>
            )}

            <div
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                dragOver ? 'border-indigo-500 bg-indigo-50' : 'border-gray-300'
              }`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
            >
              {file ? (
                <div className="flex items-center justify-center gap-3">
                  <FileSpreadsheet className="w-8 h-8 text-green-600" />
                  <div className="text-left">
                    <p className="font-medium text-gray-800">{file.name}</p>
                    <p className="text-sm text-gray-500">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setFile(null)}>
                    Rimuovi
                  </Button>
                </div>
              ) : (
                <>
                  <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-2">Trascina qui il file Excel</p>
                  <p className="text-sm text-gray-400 mb-4">oppure</p>
                  <label>
                    <Input
                      type="file"
                      accept=".xlsx,.xls"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <Button variant="outline" asChild>
                      <span>Sfoglia file</span>
                    </Button>
                  </label>
                </>
              )}
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-800 mb-2">Formato file supportato:</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Prima riga: nomi diagnostiche (RIS, RX, TC, RMN, etc.)</li>
                <li>• Seconda riga: fasce orarie (8-14, 14-20)</li>
                <li>• Prima colonna: numero giorno (1, 2, 3...)</li>
                <li>• Celle: abbreviazione operatore (MARRA, SCA, BAGA...)</li>
              </ul>
            </div>

            {result && (
              <div className={`flex items-center gap-3 p-4 rounded-lg ${result.success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
                {result.success ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-600" />
                )}
                <span>{result.success ? `${result.count} turni caricati con successo!` : result.error}</span>
              </div>
            )}

            <Button 
              onClick={processExcel} 
              className="w-full bg-green-600 hover:bg-green-700"
              disabled={!file || loading}
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Upload className="w-4 h-4 mr-2" />
              )}
              Carica Turni
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}