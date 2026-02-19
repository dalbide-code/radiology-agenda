import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Stethoscope, LogIn, Loader2, Calendar, MessageSquare, User, Upload, Users, Shield, ArrowRight, KeyRound } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from '@/utils';
import TurniOggiWidget from '@/components/TurniOggiWidget';

export default function Home() {
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const isAuth = await base44.auth.isAuthenticated();
    if (isAuth) {
      const u = await base44.auth.me();
      setUser(u);
      setIsAuthenticated(true);
    }
    setIsLoading(false);
  };

  const handleLogin = () => {
    setIsLoggingIn(true);
    base44.auth.redirectToLogin(window.location.href);
  };

  const handleLogout = () => {
    base44.auth.logout();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  // Pagina di login se non autenticato
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <Card className="w-full max-w-md shadow-xl">
          <CardHeader className="text-center space-y-4 pb-2">
            <div className="mx-auto w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center">
              <Stethoscope className="w-8 h-8 text-white" />
            </div>
            <CardTitle className="text-2xl font-bold text-gray-800">
              Turni Radiologia
            </CardTitle>
            <p className="text-gray-500 text-sm">
              Gestione turni reparto radiologia
            </p>
          </CardHeader>
          <CardContent className="space-y-6 pt-4">
            <Button 
              onClick={handleLogin} 
              className="w-full bg-indigo-600 hover:bg-indigo-700 h-12 text-lg"
              disabled={isLoggingIn}
            >
              {isLoggingIn ? (
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
              ) : (
                <LogIn className="w-5 h-5 mr-2" />
              )}
              Accedi
            </Button>
            <p className="text-center text-xs text-gray-400">
              Accedi con le tue credenziali per visualizzare i turni
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Dashboard dopo il login
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Ciao, {user?.full_name || 'Utente'}!
            </h1>
            <p className="text-gray-500 text-sm">
              {user?.abbr ? `Abbreviazione: ${user.abbr}` : 'Imposta la tua abbreviazione nel profilo'}
            </p>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            Esci
          </Button>
        </div>

        {/* Widget turni ieri/oggi/domani */}
        {user?.abbr && (
          <TurniOggiWidget userAbbr={user.abbr.toUpperCase()} />
        )}

        {!user?.abbr && (
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="p-4 text-center">
              <p className="text-amber-800">
                Per vedere i tuoi turni, chiedi all'amministratore di associare la tua abbreviazione al tuo account.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Menu principale */}
        <div className="grid gap-4 md:grid-cols-2">
          <Link to={createPageUrl('VisualizzaTurni')}>
            <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-indigo-200 h-full">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-indigo-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-800">Visualizza Turni</h3>
                  <p className="text-sm text-gray-500">Vedi la turnazione completa</p>
                </div>
                <ArrowRight className="w-5 h-5 text-gray-400" />
              </CardContent>
            </Card>
          </Link>

          <Link to={createPageUrl('TurniPersonali')}>
            <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-blue-200 h-full">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                  <User className="w-6 h-6 text-blue-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-800">I Miei Turni</h3>
                  <p className="text-sm text-gray-500">Solo i tuoi turni personali</p>
                </div>
                <ArrowRight className="w-5 h-5 text-gray-400" />
              </CardContent>
            </Card>
          </Link>

          <Link to={createPageUrl('Messaggi')}>
            <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-green-200 h-full">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                  <MessageSquare className="w-6 h-6 text-green-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-800">Messaggi</h3>
                  <p className="text-sm text-gray-500">Richieste e notifiche</p>
                </div>
                <ArrowRight className="w-5 h-5 text-gray-400" />
              </CardContent>
            </Card>
          </Link>

          <Link to={createPageUrl('CambioPassword')}>
            <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-gray-200 h-full">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center">
                  <KeyRound className="w-6 h-6 text-gray-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-800">Cambia Password</h3>
                  <p className="text-sm text-gray-500">Modifica le credenziali</p>
                </div>
                <ArrowRight className="w-5 h-5 text-gray-400" />
              </CardContent>
            </Card>
          </Link>

          {user?.role === 'admin' && (
            <>
              <Link to={createPageUrl('CaricaTurni')}>
                <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-emerald-200 h-full">
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                      <Upload className="w-6 h-6 text-emerald-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800">Carica Turni</h3>
                      <p className="text-sm text-gray-500">Importa da Excel</p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-400" />
                  </CardContent>
                </Card>
              </Link>

              <Link to={createPageUrl('GestisciUtenti')}>
                <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-purple-200 h-full">
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                      <Users className="w-6 h-6 text-purple-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800">Gestisci Operatori</h3>
                      <p className="text-sm text-gray-500">Crea e modifica operatori</p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-400" />
                  </CardContent>
                </Card>
              </Link>

              <Link to={createPageUrl('GestisciRichieste')}>
                <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-orange-200 h-full">
                  <CardContent className="p-6 flex items-center gap-4">
                    <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                      <Shield className="w-6 h-6 text-orange-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800">Gestisci Richieste</h3>
                      <p className="text-sm text-gray-500">Approva cambi turno</p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-400" />
                  </CardContent>
                </Card>
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}