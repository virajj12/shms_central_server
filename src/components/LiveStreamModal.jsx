import React, { useState, useEffect } from 'react';
import { Video } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function LiveStreamModal({ isOpen, onClose, node }) {
  const [selectedCamId, setSelectedCamId] = useState('');

  useEffect(() => {
    if (node && node.cameras && node.cameras.length > 0) {
      setSelectedCamId(node.cameras[0].id);
    }
  }, [node]);

  if (!node) return null;

  const cameras = node.cameras || [];
  const streamUrl = selectedCamId ? `/api/proxy/stream/${node.id}/${selectedCamId}` : '';

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl p-0 gap-0 overflow-hidden">
        {/* Modal Header */}
        <DialogHeader className="p-4 border-b border-border text-left">
          <DialogTitle className="flex items-center gap-2">
            <Video className="h-4 w-4 text-muted-foreground" />
            <span>{node.name} &mdash; Live CCTV Feeds</span>
          </DialogTitle>
          <DialogDescription>
            {node.hotel_name} &bull; {node.location}
          </DialogDescription>
        </DialogHeader>

        {/* Camera Switcher Pills */}
        <div className="px-4 py-2.5 border-b border-border bg-muted/40 flex items-center gap-1.5 overflow-x-auto">
          {cameras.length === 0 ? (
            <span className="text-xs text-muted-foreground">No cameras attached</span>
          ) : (
            cameras.map((c) => (
              <Button
                key={c.id}
                variant={selectedCamId === c.id ? 'default' : 'outline'}
                size="xs"
                onClick={() => setSelectedCamId(c.id)}
              >
                {c.name}
              </Button>
            ))
          )}
        </div>

        {/* Video Player Stage */}
        <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden">
          {streamUrl ? (
            <img
              src={streamUrl}
              alt="Live Edge Stream"
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="text-muted-foreground text-xs">No active camera stream</div>
          )}

          <Badge variant="outline" className="absolute top-3 left-3 bg-black/75 border-border/60 text-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>Live Stream</span>
          </Badge>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-border text-right bg-muted/30">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close Stream
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
