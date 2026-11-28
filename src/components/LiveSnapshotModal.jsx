import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { api } from '../services/api';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function LiveSnapshotModal({ isOpen, onClose, node }) {
  const [selectedCamId, setSelectedCamId] = useState('');
  const [image, setImage] = useState('');
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const cameras = node?.cameras || [];

  const fetchSnapshot = useCallback(
    async (cameraId) => {
      if (!node) return;
      setLoading(true);
      setError('');
      setImage('');
      setMeta(null);
      try {
        const result = await api.requestSnapshot(node.id, cameraId || null);
        const imgSrc = result.image_base64
          ? `data:image/jpeg;base64,${result.image_base64}`
          : (result.snapshot_url || '');
        if (!imgSrc) {
          throw new Error('Edge returned an empty snapshot');
        }
        setImage(imgSrc);
        setMeta(result);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [node]
  );

  useEffect(() => {
    if (!isOpen || !node) return;
    const firstCamera = node.cameras?.[0]?.id || '';
    setSelectedCamId(firstCamera);
    fetchSnapshot(firstCamera);
  }, [isOpen, node, fetchSnapshot]);

  if (!node) return null;

  const handleSelectCamera = (cameraId) => {
    setSelectedCamId(cameraId);
    fetchSnapshot(cameraId);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl p-0 gap-0 overflow-hidden">
        <DialogHeader className="p-4 border-b border-border text-left">
          <DialogTitle className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-muted-foreground" />
            <span>{node.name} &mdash; Live Snapshot</span>
          </DialogTitle>
          <DialogDescription>
            {node.hotel_name} &bull; {node.location}
          </DialogDescription>
        </DialogHeader>

        <div className="px-4 py-2.5 border-b border-border bg-muted/40 flex items-center gap-1.5 overflow-x-auto">
          {cameras.length === 0 ? (
            <span className="text-xs text-muted-foreground">No cameras attached</span>
          ) : (
            cameras.map((camera) => (
              <Button
                key={camera.id}
                variant={selectedCamId === camera.id ? 'default' : 'outline'}
                size="xs"
                onClick={() => handleSelectCamera(camera.id)}
                disabled={loading}
              >
                {camera.name}
              </Button>
            ))
          )}
        </div>

        <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden">
          {loading && (
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <Loader2 className="h-7 w-7 animate-spin text-foreground" />
              <span className="text-xs">Requesting snapshot from edge...</span>
            </div>
          )}

          {!loading && image && (
            <img
              src={image}
              alt={`Live snapshot from ${node.name}`}
              className="w-full h-full object-contain"
            />
          )}

          {!loading && !image && (
            <div className="flex flex-col items-center gap-2 px-8 text-center text-rose-400">
              <AlertTriangle className="h-7 w-7" />
              <span className="text-xs">{error || 'No snapshot received'}</span>
            </div>
          )}

          {!loading && image && (
            <Badge variant="outline" className="absolute top-3 left-3 bg-black/75 border-border/60 text-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span>On-Demand Snapshot</span>
            </Badge>
          )}
        </div>

        <div className="p-3 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-muted/30">
          <div className="text-xs text-muted-foreground tabular-nums">
            {meta?.camera_name && <span>{meta.camera_name} &bull; </span>}
            {meta?.timestamp ? new Date(meta.timestamp).toLocaleString() : 'Awaiting capture'}
            {error && image && <span className="text-amber-300"> &bull; refresh failed</span>}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchSnapshot(selectedCamId)}
              disabled={loading}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={onClose}
            >
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
