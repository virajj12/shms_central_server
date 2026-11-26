import React, { useState } from 'react';
import { Camera, RefreshCw, Sliders, Trash2, CheckCircle, Copy, Check } from 'lucide-react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardAction,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/sonner';

export default function NodeCard({
  node,
  onApprove,
  onRequestSnapshot,
  onTriggerSync,
  onOpenConfig,
  onDelete,
}) {
  const [copiedId, setCopiedId] = useState(false);
  const isOnline = node.status === 'online';
  const isPending = node.status === 'pending' || node.enrollment_status === 'pending';
  const cameras = node.cameras || [];
  const telemetry = node.telemetry || {};
  const unsynced = Number(node.unsynced_count || 0);
  const lastSeen = node.last_heartbeat
    ? new Date(node.last_heartbeat).toLocaleTimeString()
    : 'N/A';
  const lastSync = node.last_hourly_sync
    ? new Date(node.last_hourly_sync).toLocaleTimeString()
    : 'Never';

  return (
    <Card className="justify-between p-5 hover:border-zinc-700">
      <div className="space-y-4">
        {/* Header */}
        <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full shrink-0 ${isOnline ? 'bg-emerald-500' : 'bg-muted-foreground'}`} />
              <CardTitle className="text-sm font-semibold truncate" title={node.name}>
                {node.name}
              </CardTitle>
            </div>
            <CardDescription className="truncate">
              {node.hotel_name} &bull; {node.location}
            </CardDescription>
          </div>

          <CardAction className="m-0 shrink-0">
            <Badge variant={isOnline ? 'outline' : 'destructive'} className="capitalize">
              {node.status}
            </Badge>
          </CardAction>
        </CardHeader>

        <CardContent className="space-y-3">
          {/* Telemetry Row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-lg bg-muted/40 border border-border text-xs">
            <div className="col-span-2 sm:col-span-1 min-w-0">
              <span className="text-muted-foreground block text-[11px]">Session ID</span>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="font-medium text-foreground truncate block tabular-nums" title={node.id}>
                  {node.id}
                </span>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigator.clipboard.writeText(node.id);
                    toast.success(`Kitchen session ID ${node.id} copied`);
                    setCopiedId(true);
                    setTimeout(() => setCopiedId(false), 2000);
                  }}
                  title="Copy Kitchen Session ID"
                >
                  {copiedId ? (
                    <Check className="h-3 w-3 text-foreground" />
                  ) : (
                    <Copy className="h-3 w-3 text-muted-foreground" />
                  )}
                </Button>
              </div>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">Cameras</span>
              <span className="font-medium text-foreground block mt-0.5 tabular-nums">{cameras.length} Active</span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">Last Ping</span>
              <span className="text-muted-foreground block mt-0.5 tabular-nums">{lastSeen}</span>
            </div>
          </div>

          {/* Duplex Sync Strip */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline">
              <span className={`h-1.5 w-1.5 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-muted-foreground'}`} />
              {isOnline ? 'Duplex linked' : 'Offline'}
            </Badge>
            {unsynced > 0 && (
              <Badge variant="warning" className="tabular-nums">
                {unsynced} unsynced
              </Badge>
            )}
            <Badge variant="secondary" className="tabular-nums">
              Synced {lastSync}
            </Badge>
            {telemetry.cpu_percent != null && (
              <Badge variant="outline" className="tabular-nums">
                CPU {Math.round(telemetry.cpu_percent)}%
              </Badge>
            )}
          </div>

          {/* Active Cameras Badges */}
          <div>
            <span className="text-xs font-medium text-muted-foreground block mb-1.5">Monitored Feeds</span>
            <div className="flex flex-wrap gap-1.5">
              {cameras.length === 0 ? (
                <span className="text-xs text-muted-foreground">No cameras attached</span>
              ) : (
                cameras.map((c) => (
                  <Badge key={c.id || c.name} variant="outline" className="font-normal">
                    <span className={`h-1.5 w-1.5 rounded-full ${c.connected ? 'bg-emerald-500' : 'bg-muted-foreground'}`} />
                    <span className="text-foreground">{c.name}</span>
                    {c.fps != null && <span className="text-muted-foreground tabular-nums">{c.fps} fps</span>}
                  </Badge>
                ))
              )}
            </div>
          </div>
        </CardContent>
      </div>

      {/* Action Toolbar */}
      <CardFooter className="mt-4 pt-4 border-t border-border flex flex-wrap items-center justify-between gap-2">
        {isPending ? (
          <Button
            className="flex-1"
            onClick={() => onApprove && onApprove(node.request_id || node.id)}
            title="Approve this kitchen node to grant cloud access"
          >
            <CheckCircle className="h-4 w-4" />
            <span>Approve &amp; Connect Node</span>
          </Button>
        ) : (
          <>
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => onRequestSnapshot(node)}
              disabled={!isOnline}
              title={isOnline ? "Capture a live JPEG snapshot from the edge camera" : "Edge appliance is offline"}
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Snapshot</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onTriggerSync(node)}
              disabled={!isOnline}
              title={isOnline ? "Ask the edge to sync pending incidents now" : "Edge appliance is offline"}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Sync</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenConfig(node)}
              title="Remote Edge Settings & AMFV"
            >
              <Sliders className="h-3.5 w-3.5" />
              <span>Config</span>
            </Button>
          </>
        )}

        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => onDelete(node.id)}
          className="text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10"
          title="Deregister Node"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}
