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
    <section className="px-3 sm:px-6 pt-4 sm:pt-5 pb-1">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        <Card size="sm" className="gap-1.5 p-3 sm:p-4">
          <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 pb-1">
            <CardTitle className="text-[11px] sm:text-xs font-medium text-muted-foreground truncate">
              Edges Online
            </CardTitle>
            <Activity className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {online} <span className="text-xs sm:text-sm font-normal text-muted-foreground">/ {total}</span>
            </div>
          </CardContent>
        </Card>

        <Card size="sm" className="gap-1.5 p-3 sm:p-4">
          <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 pb-1">
            <CardTitle className="text-[11px] sm:text-xs font-medium text-muted-foreground truncate">
              Active Cameras
            </CardTitle>
            <Camera className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {cameras}
            </div>
          </CardContent>
        </Card>

        <Card size="sm" className="gap-1.5 p-3 sm:p-4">
          <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 pb-1">
            <CardTitle className="text-[11px] sm:text-xs font-medium text-muted-foreground truncate">
              Fleet Violations
            </CardTitle>
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {totalViolations}
            </div>
          </CardContent>
        </Card>

        <Card size="sm" className="gap-1.5 p-3 sm:p-4">
          <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 pb-1">
            <CardTitle className="text-[11px] sm:text-xs font-medium text-muted-foreground truncate">
              Pest Incursions
            </CardTitle>
            <Bug className={`h-3.5 w-3.5 shrink-0 ${pests > 0 ? 'text-rose-400' : 'text-muted-foreground'}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-xl sm:text-2xl font-bold tracking-tight tabular-nums ${pests > 0 ? 'text-rose-400' : 'text-foreground'}`}>
              {pests}
            </div>
          </CardContent>
        </Card>

        <Card size="sm" className="gap-1.5 p-3 sm:p-4">
          <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 pb-1">
            <CardTitle className="text-[11px] sm:text-xs font-medium text-muted-foreground truncate">
              Hygiene Breaches
            </CardTitle>
            <ShieldAlert className={`h-3.5 w-3.5 shrink-0 ${hygiene > 0 ? 'text-amber-300' : 'text-muted-foreground'}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-xl sm:text-2xl font-bold tracking-tight tabular-nums ${hygiene > 0 ? 'text-amber-300' : 'text-foreground'}`}>
              {hygiene}
            </div>
          </CardContent>
        </Card>

        <Card size="sm" className="gap-1.5 p-3 sm:p-4">
          <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 pb-1">
            <CardTitle className="text-[11px] sm:text-xs font-medium text-muted-foreground truncate">
              Highest Risk
            </CardTitle>
            <Building2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xs sm:text-sm font-semibold truncate text-foreground pt-1" title={riskHotel}>
              {riskHotel}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
