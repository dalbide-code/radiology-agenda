import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, ArrowLeft, Loader2, Users, CheckCircle, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from '@/utils';
import { toast } from "sonner";

const DIAGNOSTICHE = ['RIS', 'RX', 'DOS', 'EMODINAMICA', 'SEN', 'IBRIDA', 'NCH', 'ANT', 'TC', 'RMN', 'ECO', 'SENO'];

export default function GestisciUtenti() {
  const [operatori, setOperatori] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingOperatore, setEditingOperatore] = useState(null);
  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    abbr: '',
    diagnostiche: [],
    ruolo: 'user'
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadOperatori();
  }, []);

  const loadOperatori = async () => {
    const lista = await base44.entities.Operatore.list();
    setOperatori(lista);
    setLoading(false);
  };

  const handleOpenDialog = (operatore = null) => {
    if (operatore) {
      setEditingOperatore(operatore);
      setFormData({
        nome: operatore.nome || '',
        email: operatore.email || '',
        abbr: operatore.abbr || '',
        diagnostiche: operatore.diagnostiche || [],
        ruolo: operatore.ruolo || 'user'
      });
    } else {
      setEditingOperatore(null);
      setFormData({
        nome: '',
        email: '',
        abbr: '',
        diagnostiche: [],
        ruolo: 'user'
      });
    }
    setDialogOpen(true);
  };

  const handleDiagnosticaChange = (diag, checked) => {
    if (checked) {
      setFormData({ ...formData, diagnostiche: [...formData.diagnostiche, diag] });
    } else {
      setFormData({ ...formData, diagnostiche: formData.diagnostiche.filter(d => d !== diag) });
    }
  };

  const handleSave = async () => {
    if (!formData.nome || !formData.abbr) {
      toast.error('Nome e abbreviazione sono obbligatori');
      return;
    }
    
    setSaving(true);
    
    if (editingOperatore) {
      await base44.entities.Operatore.update(editingOperatore.id, {
        nome: formData.nome,
        email: formData.email,
        abbr: formData.abbr.toUpperCase(),
        diagnostiche: formData.diagnostiche,
        ruolo: formData.ruolo
      });
      toast.success('Operatore aggiornato');
    } else {
      await base44.entities.Operatore.create({
        nome: formData.nome,
        email: formData.email,
        abbr: formData.abbr.toUpperCase(),
        diagnostiche: formData.diagnostiche,
        ruolo: formData.ruolo,
        email_confermata: false,
        attivo: true
      });
      toast.success('Operatore creato');
    }

    setDialogOpen(false);
    setSaving(false);
    loadOperatori();
  };

  const handleDelete = async (operatoreId) => {
    if (confirm('Sei sicuro di voler eliminare questo operatore?')) {
      await base44.entities.Operatore.delete(operatoreId);
      toast.success('Operatore eliminato');
      loadOperatori();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <Link to={createPageUrl('Home')} className="inline-flex items-center text-indigo-600 hover:text-indigo-700 mb-4">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Torna alla dashboard
        </Link>

        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Users className="w-6 h-6 text-indigo-600" />
              Gestisci Operatori
            </h1>
            <p className="text-gray-500 text-sm mt-1">Crea, modifica ed elimina operatori del sistema</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => handleOpenDialog()} className="bg-indigo-600 hover:bg-indigo-700">
                <Plus className="w-4 h-4 mr-2" />
                Nuovo Operatore
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {editingOperatore ? 'Modifica Operatore' : 'Nuovo Operatore'}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label>Nome Completo *</Label>
                  <Input
                    value={formData.nome}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                    placeholder="Mario Rossi"
                  />
                </div>

                <div>
                  <Label>Abbreviazione (come nei turni) *</Label>
                  <Input
                    value={formData.abbr}
                    onChange={(e) => setFormData({ ...formData, abbr: e.target.value.toUpperCase() })}
                    placeholder="es. MARRA, SCA, BAGA..."
                    className="uppercase"
                  />
                </div>

                <div>
                  <Label>Email (opzionale)</Label>
                  <Input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="email@esempio.com"
                  />
                </div>

                <div>
                  <Label>Ruolo</Label>
                  <Select value={formData.ruolo} onValueChange={(v) => setFormData({ ...formData, ruolo: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">Utente Base</SelectItem>
                      <SelectItem value="admin">Amministratore</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="mb-2 block">Diagnostiche abilitate</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {DIAGNOSTICHE.map(diag => (
                      <div key={diag} className="flex items-center space-x-2">
                        <Checkbox
                          id={diag}
                          checked={formData.diagnostiche.includes(diag)}
                          onCheckedChange={(checked) => handleDiagnosticaChange(diag, checked)}
                        />
                        <label htmlFor={diag} className="text-sm">{diag}</label>
                      </div>
                    ))}
                  </div>
                </div>

                <Button onClick={handleSave} className="w-full" disabled={saving}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  {editingOperatore ? 'Salva Modifiche' : 'Crea Operatore'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Abbreviazione</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Confermata</TableHead>
                  <TableHead>Ruolo</TableHead>
                  <TableHead>Diagnostiche</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {operatori.map(op => (
                  <TableRow key={op.id}>
                    <TableCell className="font-medium">{op.nome || '-'}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono font-bold">
                        {op.abbr || '-'}
                      </Badge>
                    </TableCell>
                    <TableCell>{op.email || '-'}</TableCell>
                    <TableCell>
                      {op.email ? (
                        op.email_confermata ? (
                          <CheckCircle className="w-5 h-5 text-green-500" />
                        ) : (
                          <XCircle className="w-5 h-5 text-gray-300" />
                        )
                      ) : '-'}
                    </TableCell>
                    <TableCell>
                      <Badge className={op.ruolo === 'admin' ? 'bg-indigo-100 text-indigo-800' : 'bg-gray-100 text-gray-800'}>
                        {op.ruolo === 'admin' ? 'Admin' : 'Utente'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {(op.diagnostiche || []).slice(0, 3).map(d => (
                          <Badge key={d} variant="secondary" className="text-xs">{d}</Badge>
                        ))}
                        {(op.diagnostiche || []).length > 3 && (
                          <Badge variant="secondary" className="text-xs">+{op.diagnostiche.length - 3}</Badge>
                        )}
                        {(!op.diagnostiche || op.diagnostiche.length === 0) && '-'}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(op)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(op.id)} className="text-red-500 hover:text-red-700">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {operatori.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-gray-500 py-8">
                      Nessun operatore trovato
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}