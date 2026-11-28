import React, { useState, useEffect } from 'react';
import { ShieldCheck, ZoomIn, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { toast } from '@/components/ui/sonner';

export default function EvidenceVault({ hotels = [], onViolationsChanged, ownerId = null }) {
  const [violations, setViolations] = useState([]);
  const [selectedHotel, setSelectedHotel] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [zoomItem, setZoomItem] = useState(null);

  const fetchViolations = async () => {
    try {
      const data = await api.getViolations({
        owner_id: ownerId,
        category: categoryFilter,
        hotel_name: selectedHotel,
        limit: 80,
      });
      setViolations(data || []);
    } catch (e) {
      console.error('Failed to load violations', e);
    }
  };

  useEffect(() => {
    fetchViolations();
  }, [selectedHotel, categoryFilter, ownerId]);

  const handleAcknowledge = async (id, e) => {
    e.stopPropagation();
    try {
      await api.acknowledgeViolation(id);
      toast.success('Incident violation marked as reviewed');
      setViolations((prev) =>
        prev.map((v) => (v.id === id ? { ...v, acknowledged: true } : v))
      );
      onViolationsChanged?.();
    } catch (e) {
      console.error('Failed to acknowledge', e);
      toast.error('Failed to update violation status');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">Surveillance Evidence Vault</h2>
          <p className="text-sm text-muted-foreground">High-resolution frames captured during confirmed AMFV violations</p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
          {/* Hotel Filter */}
          <Select value={selectedHotel} onValueChange={setSelectedHotel}>
            <SelectTrigger className="w-full sm:w-[180px] h-9">
              <SelectValue placeholder="All Hotel Branches" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Hotel Branches</SelectItem>
              {hotels.map((h) => (
                <SelectItem key={h} value={h}>{h}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Category Tabs */}
          <Tabs value={categoryFilter} onValueChange={setCategoryFilter} className="w-full sm:w-auto">
            <TabsList className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="pest">Pest</TabsTrigger>
              <TabsTrigger value="hygiene">Hygiene</TabsTrigger>
            </TabsList>
          </Tabs>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchViolations}
            className="h-9"
            title="Refresh evidence snapshots"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {violations.length === 0 ? (
          <Card className="col-span-full py-16 text-center items-center justify-center border-dashed">
            <ShieldCheck className="h-9 w-9 mx-auto mb-2 text-muted-foreground" />
            <div className="text-sm font-semibold text-foreground">No Violations Found</div>
            <div className="text-xs text-muted-foreground mt-1">All monitored kitchens are currently operating within compliance limits.</div>
          </Card>
        ) : (
          violations.map((item) => {
            const isPest = item.category === 'pest';
            const labelNice = item.label.replace('_', ' ').toUpperCase();
            const imgUrl = item.snapshot_url;

            return (
              <Card
                key={item.id}
                className="p-0 gap-0 overflow-hidden hover:border-zinc-700"
              >
                <div
                  className="relative aspect-video bg-black cursor-pointer group"
                  onClick={() => imgUrl && setZoomItem(item)}
                >
                  {imgUrl ? (
                    <img
                      src={imgUrl}
                      alt={labelNice}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                      No Image Recorded
                    </div>
                  )}

                  <div className="absolute top-2 left-2 flex items-center gap-1.5">
                    <Badge variant={isPest ? 'destructive' : 'warning'} className="capitalize">
                      {item.category}
                    </Badge>
                    <Badge variant="outline" className="bg-black/75 border-border/60 text-foreground tabular-nums">
                      {Math.round((item.confidence || 0) * 100)}%
                    </Badge>
                  </div>

                  <div className="absolute bottom-2 right-2 p-1.5 rounded-md bg-black/70 text-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                    <ZoomIn className="h-3.5 w-3.5" />
                  </div>
                </div>

                <CardContent className="p-3.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-foreground truncate">{labelNice}</div>
                    <div className="text-muted-foreground truncate mt-0.5 tabular-nums">
                      {item.hotel_name || 'Kitchen'} &bull; {item.timestamp}
                    </div>
                  </div>

                  <Button
                    variant={item.acknowledged ? 'outline' : 'secondary'}
                    size="xs"
                    onClick={(e) => handleAcknowledge(item.id, e)}
                    className={item.acknowledged ? 'text-muted-foreground cursor-default' : ''}
                  >
                    {item.acknowledged ? 'Reviewed' : 'Review'}
                  </Button>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Zoom Inspector Dialog */}
      <Dialog open={Boolean(zoomItem)} onOpenChange={(open) => !open && setZoomItem(null)}>
        <DialogContent className="max-w-4xl p-0 gap-0 overflow-hidden">
          {zoomItem && (
            <>
              <DialogHeader className="p-4 border-b border-border text-left">
                <DialogTitle>
                  {zoomItem.label.replace('_', ' ').toUpperCase()} Evidence
                </DialogTitle>
                <DialogDescription className="tabular-nums">
                  {zoomItem.hotel_name} &bull; {zoomItem.timestamp} &bull; Confidence: {Math.round((zoomItem.confidence || 0) * 100)}%
                </DialogDescription>
              </DialogHeader>
              <div className="relative bg-black aspect-video flex items-center justify-center overflow-hidden">
                <img src={zoomItem.snapshot_url} alt="Evidence Full" className="max-h-[70vh] w-auto object-contain" />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
