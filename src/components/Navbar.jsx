import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Inbox,
  LogOut,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  UserCheck,
  XCircle,
  KeyRound,
  X,
  Building2,
  ExternalLink,
} from 'lucide-react';
import { api } from '../services/api';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/sonner';

export default function Navbar({
  overview,
  user,
  onLogout,
  hotels = [],
  selectedHotelId = 'all',
  onSelectHotel,
  currentHotel = null,
}) {
  const [clock, setClock] = useState('');
  const [ownerInfo, setOwnerInfo] = useState(null);
  const [pending, setPending] = useState([]);
  const [showPending, setShowPending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedVanity, setCopiedVanity] = useState(false);
  const [loadingPending, setLoadingPending] = useState(false);

  // Pairing PIN Modal State
  const [showPairingModal, setShowPairingModal] = useState(false);
  const [pairingHotel, setPairingHotel] = useState('');
  const [pairingKitchen, setPairingKitchen] = useState('Main Prep Kitchen');
  const [generatedCode, setGeneratedCode] = useState(null);
  const [generatingPin, setGeneratingPin] = useState(false);
  const [copiedPin, setCopiedPin] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setClock(now.toLocaleTimeString('en-US', { hour12: false }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const activeOwnerId = user?.is_superadmin
    ? (selectedHotelId !== 'all' ? selectedHotelId : null)
    : user?.owner_id;

  const loadOwnerData = useCallback(async () => {
    if (!user || user.is_superadmin) return;
    try {
      const [info, enrollment] = await Promise.all([
        api.getOwnerInfo(activeOwnerId),
        api.getPendingEnrollments(activeOwnerId),
      ]);
      setOwnerInfo(info);
      const rawEdges = Array.isArray(enrollment) ? enrollment : (enrollment?.edges || []);
      setPending(rawEdges);
    } catch (error) {
      console.error('Owner data load failed', error);
    }
  }, [user, activeOwnerId]);

  useEffect(() => {
    loadOwnerData();
    const interval = setInterval(loadOwnerData, 10000);
    return () => clearInterval(interval);
  }, [loadOwnerData]);

  // Set default pairing hotel name when hotel changes
  useEffect(() => {
    if (currentHotel) {
      setPairingHotel(currentHotel.name);
    } else if (selectedHotelId && selectedHotelId !== 'all') {
      const h = hotels.find((item) => item.id === selectedHotelId);
      if (h) setPairingHotel(h.name);
    } else {
      setPairingHotel(ownerInfo?.company_name || '');
    }
  }, [currentHotel, selectedHotelId, hotels]);

  const total = overview?.total_nodes || 0;
  const online = overview?.online_nodes || 0;
  const ownerId = currentHotel?.id || ownerInfo?.id || user?.owner_id || 'OWN-DEFAULT-SYSTEM';
  const companyName = currentHotel?.name || user?.hotel_name || ownerInfo?.company_name || 'Hotel Management';
  const hotelSlug = currentHotel?.slug || user?.slug || (hotels.find((h) => h.id === ownerId)?.slug);

  const copyOwnerId = async () => {
    try {
      await navigator.clipboard.writeText(ownerId);
      toast.success('Organization ID copied to clipboard');
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      console.error('Copy owner ID failed', error);
    }
  };

  const copyVanityLink = async () => {
    if (!hotelSlug) return;
    try {
      const url = `${window.location.origin}/${hotelSlug}`;
      await navigator.clipboard.writeText(url);
      toast.success(`Copied portal URL: ${url}`);
      setCopiedVanity(true);
      setTimeout(() => setCopiedVanity(false), 2000);
    } catch (error) {
      console.error('Copy vanity failed', error);
    }
  };

  const refreshPending = async () => {
    setLoadingPending(true);
    try {
      await loadOwnerData();
    } finally {
      setLoadingPending(false);
    }
  };

  const approveEnrollment = async (requestId) => {
    try {
      await api.approveEnrollment(requestId);
      toast.success('Enrollment approved successfully');
      await loadOwnerData();
    } catch (error) {
      toast.error(error.message || 'Failed to approve enrollment');
    }
  };

  const rejectEnrollment = async (requestId) => {
    const reason = window.prompt('Reason for rejecting this enrollment:', 'Rejected by owner');
    if (reason === null) return;
    try {
      await api.rejectEnrollment(requestId, reason);
      toast.success('Enrollment request rejected');
      await loadOwnerData();
    } catch (error) {
      toast.error(error.message || 'Failed to reject enrollment');
    }
  };

  const handleGeneratePairingCode = async (e) => {
    e?.preventDefault();
    setGeneratingPin(true);
    try {
      const targetOwner = user?.is_superadmin
        ? (selectedHotelId !== 'all' ? selectedHotelId : ownerId)
        : user?.owner_id;

      const result = await api.createPairingCode({
        owner_id: targetOwner,
        hotel_name: pairingHotel || companyName,
        kitchen_name: pairingKitchen || 'Main Kitchen',
        ttl_minutes: 60,
      });
      setGeneratedCode(result);
      toast.success('Pairing code generated successfully');
    } catch (err) {
      toast.error(`Failed to generate pairing code: ${err.message}`);
    } finally {
      setGeneratingPin(false);
    }
  };

  return (
    <>
      <header className="min-h-14 py-2 border-b border-border bg-background/95 backdrop-blur sticky top-0 z-40 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3">
        {/* Left Brand */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="h-8 w-8 rounded-md bg-muted border border-border flex items-center justify-center shrink-0">
            {user?.is_superadmin ? (
              <ShieldAlert className="h-4 w-4 text-foreground" />
            ) : currentHotel ? (
              <Building2 className="h-4 w-4 text-foreground" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-foreground" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-semibold text-foreground tracking-tight truncate">
                {user?.is_superadmin
                  ? 'SHMS Operator'
                  : currentHotel
                  ? currentHotel.name
                  : companyName}
              </span>
              <Badge variant="secondary" className="hidden xs:inline-flex shrink-0">
                {user?.is_superadmin ? 'Operator' : 'Hotel'}
              </Badge>
            </div>
            <div className="text-xs text-muted-foreground hidden sm:block truncate">
              {user?.is_superadmin
                ? 'Tenant & Endpoint Provisioning'
                : 'Kitchen Fleet Management'}
            </div>
          </div>
        </div>

        {/* Center: Navigation info */}
        <div className="hidden md:flex items-center gap-2">
          {user?.is_superadmin ? (
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-muted/60 border border-border text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
              <span className="text-foreground font-medium">
                {hotels.length} Hotel{hotels.length === 1 ? '' : 's'} Managed
              </span>
              <span className="text-muted-foreground">&bull;</span>
              <span className="tabular-nums text-muted-foreground">{clock}</span>
            </div>
          ) : (
            hotelSlug && (
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted/60 border border-border text-xs">
                <span className="text-muted-foreground">Portal:</span>
                <span className="font-medium text-foreground">/{hotelSlug}</span>
                <button
                  onClick={copyVanityLink}
                  className="p-0.5 rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                  title="Copy hotel portal URL to clipboard"
                >
                  {copiedVanity ? (
                    <Check className="h-3 w-3 text-foreground" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>
            )
          )}

          {/* Health Pill (Hotel Tenants Only) */}
          {!user?.is_superadmin && (
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-muted/60 border border-border text-xs">
              <span className={`h-1.5 w-1.5 rounded-full ${online > 0 ? 'bg-emerald-500' : 'bg-muted-foreground'}`} />
              <span className="text-foreground font-medium tabular-nums">
                {online} of {total} Node{total === 1 ? '' : 's'} Online
              </span>
              <span className="text-muted-foreground">&bull;</span>
              <span className="tabular-nums text-muted-foreground">{clock}</span>
            </div>
          )}
        </div>

        {/* Right User Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {!user?.is_superadmin && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={copyOwnerId}
                className="hidden xl:flex items-center gap-2 font-normal"
                title={`Copy owner ID: ${ownerId}`}
              >
                <span className="text-xs text-muted-foreground truncate max-w-[140px]">{ownerId}</span>
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-foreground" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                )}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowPairingModal(true);
                  if (!generatedCode) handleGeneratePairingCode();
                }}
                title="Generate a 6-digit PIN to pair a new kitchen edge server"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Pairing PIN</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowPending(true)}
                className="relative"
                title="Review pending edge enrollments"
              >
                <Inbox className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Approvals</span>
                {pending.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-semibold tabular-nums flex items-center justify-center">
                    {pending.length}
                  </span>
                )}
              </Button>
            </>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="hidden md:flex items-center gap-2">
                <UserCheck className="h-3.5 w-3.5" />
                <span className="font-medium text-foreground">
                  {user?.username || user?.user || 'Admin'}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div>
                  <div className="font-semibold text-foreground">{user?.username || user?.user || 'Admin'}</div>
                  <div className="text-xs text-muted-foreground font-normal">
                    {user?.is_superadmin ? 'Service Platform Operator' : (currentHotel ? currentHotel.name : companyName)}
                  </div>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {hotelSlug && (
                <DropdownMenuItem onClick={copyVanityLink}>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Portal Link</span>
                </DropdownMenuItem>
              )}
              {!user?.is_superadmin && (
                <DropdownMenuItem onClick={() => {
                  setShowPairingModal(true);
                  if (!generatedCode) handleGeneratePairingCode();
                }}>
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>Kitchen Pairing PIN</span>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={onLogout}>
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="outline"
            size="sm"
            onClick={onLogout}
            title="Sign out of Console"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Logout</span>
          </Button>
        </div>
      </header>

      {/* Approvals Sheet */}
      <Sheet open={showPending} onOpenChange={setShowPending}>
        <SheetContent side="right" className="flex flex-col w-full sm:max-w-md p-0">
          <SheetHeader className="p-4 border-b border-border text-left space-y-0">
            <div className="flex items-center justify-between gap-3 pr-8">
              <div className="min-w-0">
                <SheetTitle className="text-sm sm:text-base">Pending Edge Enrollments</SheetTitle>
                <SheetDescription className="truncate">{companyName}</SheetDescription>
              </div>
              <Button
                variant="outline"
                size="icon-sm"
                onClick={refreshPending}
                className="shrink-0"
                title="Refresh"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingPending ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {pending.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-xs">
                No pending enrollment requests.
              </div>
            ) : (
              pending.map((edge) => (
                <div
                  key={edge.request_id || edge.id}
                  className="rounded-lg border border-border bg-card p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-foreground">
                        {edge.name || edge.kitchen_name}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {edge.hotel_name} &bull; {edge.location || 'Unknown location'}
                      </div>
                    </div>
                    <Badge variant="warning">Pending</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground tabular-nums">
                    <div>ID: {edge.id}</div>
                    <div>PIN: {edge.pairing_pin || '—'}</div>
                    <div className="col-span-2 truncate">Request: {edge.request_id || edge.id}</div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Button
                      size="sm"
                      onClick={() => approveEnrollment(edge.request_id || edge.id)}
                    >
                      Approve &amp; Connect
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => rejectEnrollment(edge.request_id || edge.id)}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Pairing Session Code Dialog */}
      <Dialog open={showPairingModal} onOpenChange={setShowPairingModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-muted-foreground" />
              <DialogTitle>Kitchen Pairing Session PIN</DialogTitle>
            </div>
            <DialogDescription className="pt-1">
              Generate a 6-digit session PIN to share with a kitchen edge computer. When entered in the Edge Server&apos;s connection modal, it immediately links and auto-approves under this hotel.
            </DialogDescription>
          </DialogHeader>

          {generatedCode ? (
            <div className="bg-muted/50 border border-border rounded-lg p-4 text-center space-y-3">
              <span className="text-xs font-medium text-muted-foreground">
                Active 6-Digit Pairing PIN
              </span>
              <div className="text-3xl font-bold tracking-widest text-foreground tabular-nums">
                {generatedCode.code}
              </div>
              <div className="text-[11px] text-zinc-400">
                Valid for 60 minutes &bull; Hotel:{' '}
                <span className="text-zinc-200 font-semibold">{generatedCode.hotel_name}</span>
              </div>
              <Button
                type="button"
                variant="default"
                size="sm"
                className="w-full font-bold"
                onClick={() => {
                  navigator.clipboard.writeText(generatedCode.code);
                  toast.success(`Pairing PIN ${generatedCode.code} copied!`);
                  setCopiedPin(true);
                  setTimeout(() => setCopiedPin(false), 2000);
                }}
              >
                {copiedPin ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copiedPin ? 'Copied PIN to Clipboard!' : 'Copy Pairing PIN'}</span>
              </Button>
            </div>
          ) : null}

          <form onSubmit={handleGeneratePairingCode} className="space-y-3 pt-2">
            <div className="space-y-1">
              <Label htmlFor="pairing-hotel-name">
                Hotel Branch Name
              </Label>
              <Input
                id="pairing-hotel-name"
                type="text"
                value={pairingHotel}
                onChange={(e) => setPairingHotel(e.target.value)}
                placeholder="Enter hotel branch name"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="pairing-kitchen-name">
                Kitchen / Section Name
              </Label>
              <Input
                id="pairing-kitchen-name"
                type="text"
                value={pairingKitchen}
                onChange={(e) => setPairingKitchen(e.target.value)}
                placeholder="e.g. Main Prep Kitchen"
              />
            </div>
            <Button
              type="submit"
              variant="secondary"
              size="sm"
              disabled={generatingPin}
              className="w-full"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${generatingPin ? 'animate-spin' : ''}`} />
              <span>{generatingPin ? 'Generating...' : 'Generate New PIN'}</span>
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
