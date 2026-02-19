import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, ChevronLeft, ChevronRight, Sun, Moon, Loader2 } from "lucide-react";
import { format, addDays, subDays } from 'date-fns';
import { it } from 'date-fns/locale';

export default function TurniOggiWidget({ userAbbr }) {
  const [turniIeri, setTurniIeri] = useState([]);
  const [turniOggi, setTurniOggi] = useState([]);
  const [turniDomani, setTurniDomani] = useState([]);
  const [loading, setLoading] = useState(true);

  const oggi = new Date();
  const ieri = subDays(oggi, 1);
  const domani = addDays(oggi, 1);

  useEffect(() => {
    loadTurni();
  }, [userAbbr]);

  const loadTurni = async () => {
    const ieriStr = format(ieri, 'yyyy-MM-dd');
    const oggiStr = format(oggi, 'yyyy-MM-dd');
    const domaniStr = format(domani, 'yyyy-MM-dd');

    // Recupera tutti i turni per le tre date
    const [allTurniIeri, allTurniOggi, allTurniDomani] = await Promise.all([
      base44.entities.Turno.filter({ data: ieriStr }),
      base44.entities.Turno.filter({ data: oggiStr }),
      base44.entities.Turno.filter({ data: domaniStr })
    ]);

    // Filtra case-insensitive lato client
    const abbrUpper = userAbbr.toUpperCase();
    setTurniIeri(allTurniIeri.filter(t => t.operatore_abbr?.toUpperCase() === abbrUpper));
    setTurniOggi(allTurniOggi.filter(t => t.operatore_abbr?.toUpperCase() === abbrUpper));
    setTurniDomani(allTurniDomani.filter(t => t.operatore_abbr?.toUpperCase() === abbrUpper));
    setLoading(false);
  };

  const renderTurni = (turni, data) => {
    if (turni.length === 0) {
      return (
        <p className="text-gray-400 text-center py-4">Nessun turno</p>
      );
    }

    const diurni = turni.filter(t => t.tipo_turno === 'diurno' || !t.tipo_turno);
    const guardie = turni.filter(t => t.tipo_turno === 'guardia');

    return (
      <div className="space-y-3">
        {diurni.length > 0 && (
          <div>
            <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
              <Sun className="w-4 h-4" />
              <span>Turni Diurni</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {diurni.map(t => (
                <Badge key={t.id} className="bg-blue-100 text-blue-800">
                  {t.fascia === 'mattina' ? '8-14' : '14-20'} • {t.diagnostica}
                </Badge>
              ))}
            </div>
          </div>
        )}
        {guardie.length > 0 && (
          <div>
            <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
              <Moon className="w-4 h-4" />
              <span>Guardia/Reperibilità</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {guardie.map(t => (
                <Badge key={t.id} className="bg-purple-100 text-purple-800">
                  {t.fascia === 'mattina' ? '8-14' : '14-20'} • {t.diagnostica}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg border-indigo-100">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Calendar className="w-5 h-5 text-indigo-600" />
          I Tuoi Turni
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="oggi" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-4">
            <TabsTrigger value="ieri" className="text-xs">
              <ChevronLeft className="w-3 h-3 mr-1" />
              Ieri
            </TabsTrigger>
            <TabsTrigger value="oggi" className="text-xs font-bold">
              Oggi
            </TabsTrigger>
            <TabsTrigger value="domani" className="text-xs">
              Domani
              <ChevronRight className="w-3 h-3 ml-1" />
            </TabsTrigger>
          </TabsList>
          <TabsContent value="ieri">
            <div className="text-center text-sm text-gray-500 mb-2 capitalize">
              {format(ieri, 'EEEE d MMMM', { locale: it })}
            </div>
            {renderTurni(turniIeri, ieri)}
          </TabsContent>
          <TabsContent value="oggi">
            <div className="text-center text-sm text-gray-500 mb-2 capitalize">
              {format(oggi, 'EEEE d MMMM', { locale: it })}
            </div>
            {renderTurni(turniOggi, oggi)}
          </TabsContent>
          <TabsContent value="domani">
            <div className="text-center text-sm text-gray-500 mb-2 capitalize">
              {format(domani, 'EEEE d MMMM', { locale: it })}
            </div>
            {renderTurni(turniDomani, domani)}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}