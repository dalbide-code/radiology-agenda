import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, KeyRound, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from '@/utils';

export default function CambioPassword() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 md:p-8">
      <div className="max-w-md mx-auto">
        <Link to={createPageUrl('Home')} className="inline-flex items-center text-indigo-600 hover:text-indigo-700 mb-4">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Torna alla home
        </Link>

        <Card className="shadow-lg">
          <CardHeader className="text-center">
            <div className="mx-auto w-14 h-14 bg-indigo-100 rounded-full flex items-center justify-center mb-2">
              <KeyRound className="w-7 h-7 text-indigo-600" />
            </div>
            <CardTitle>Cambia Password</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-gray-600 text-center text-sm">
              Per modificare la tua password, clicca il pulsante qui sotto. Verrai reindirizzato alla pagina di gestione account.
            </p>
            <Button 
              className="w-full bg-indigo-600 hover:bg-indigo-700"
              onClick={() => window.open('https://base44.com/account', '_blank')}
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Gestisci Account
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}