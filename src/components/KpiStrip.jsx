import React from 'react';
import { Activity, Camera, AlertTriangle, Bug, ShieldAlert, Building2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export default function KpiStrip({ overview = {} }) {
  const online = overview.online_nodes ?? 0;
  const total = overview.total_nodes ?? 0;
  const cameras = overview.total_cameras ?? 0;
  const totalViolations = overview.total_violations ?? 0;
  const pests = overview.pest_violations ?? 0;
  const hygiene = overview.hygiene_violations ?? 0;
  const riskHotel = overview.highest_risk_hotel || 'All Compliant';

  return (
    <section className="px-4 sm:px-6 pt-5 pb-1">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card size="sm" className="gap-1.5 p-4">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Edges Online
            </CardTitle>
            <Activity className="h-3.5 w-3.5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {online} <span className="text-sm font-normal text-muted-foreground">/ {total}</span>
            </div>
          </CardContent>
        </Card>

        <Card size="sm" className="gap-1.5 p-4">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Active Cameras
            </CardTitle>
            <Camera className="h-3.5 w-3.5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {cameras}
            </div>
          </CardContent>
        </Card>

        <Card size="sm" className="gap-1.5 p-4">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Fleet Violations
            </CardTitle>
            <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {totalViolations}
            </div>
          </CardContent>
        </Card>

        <Card size="sm" className="gap-1.5 p-4">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Pest Incursions
            </CardTitle>
            <Bug className={`h-3.5 w-3.5 ${pests > 0 ? 'text-rose-400' : 'text-muted-foreground'}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold tracking-tight tabular-nums ${pests > 0 ? 'text-rose-400' : 'text-foreground'}`}>
              {pests}
            </div>
          </CardContent>
        </Card>

        <Card size="sm" className="gap-1.5 p-4">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Hygiene Breaches
            </CardTitle>
            <ShieldAlert className={`h-3.5 w-3.5 ${hygiene > 0 ? 'text-amber-300' : 'text-muted-foreground'}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold tracking-tight tabular-nums ${hygiene > 0 ? 'text-amber-300' : 'text-foreground'}`}>
              {hygiene}
            </div>
          </CardContent>
        </Card>

        <Card size="sm" className="gap-1.5 p-4">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Highest Risk Branch
            </CardTitle>
            <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-sm font-semibold truncate text-foreground pt-1" title={riskHotel}>
              {riskHotel}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
