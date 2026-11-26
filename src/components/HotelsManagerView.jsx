import React, { useState } from 'react';
import {
  Building2,
  Plus,
  ExternalLink,
  Copy,
  Check,
  KeyRound,
  Trash2,
  Power,
  ShieldCheck,
  Server,
  Users,
  Search,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Settings,
  MoreVertical,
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
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from '@/components/ui/sonner';

export default function HotelsManagerView({
  hotels = [],
  onRefresh,
}) {
  const [search, setSearch] = useState('');
  const [copiedSlug, setCopiedSlug] = useState(null);

  // Edit Hotel Details Modal
  const [editModalHotel, setEditModalHotel] = useState(null);
  const [editFormData, setEditFormData] = useState({ company_name: '', contact_email: '', max_kitchens: 20 });
  const [editing, setEditing] = useState(false);
  const [editSuccess, setEditSuccess] = useState('');
  const [editError, setEditError] = useState('');

  // Provision Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [formData, setFormData] = useState({
    company_name: '',
    slug: '',
    admin_username: '',
    admin_password: '',
    contact_email: '',
    max_kitchens: 20,
  });

  // Reset Password Modal
  const [resetModalHotel, setResetModalHotel] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetting, setResetting] = useState(false);
  const [resetSuccess, setResetSuccess] = useState('');
  const [resetError, setResetError] = useState('');

  const originUrl = window.location.origin;

  const handleCopyLink = (slug, e) => {
    e?.stopPropagation();
    const url = `${originUrl}/${slug}`;
    navigator.clipboard.writeText(url);
    toast.success(`Copied portal link: ${url}`);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  const handleNameChange = (e) => {
    const name = e.target.value;
    const autoSlug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const autoUsername = name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 14) + '_admin';

    setFormData((prev) => ({
      ...prev,
      company_name: name,
      slug: prev.slug === '' || prev.slug === autoSlug.slice(0, -1) ? autoSlug : prev.slug,
      admin_username: prev.admin_username === '' ? autoUsername : prev.admin_username,
    }));
  };

  const handleCreateHotel = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError('');
    try {
      await api.createHotel(formData);
      toast.success(`Hotel "${formData.company_name}" created successfully!`);
      setShowCreateModal(false);
      setFormData({
        company_name: '',
        slug: '',
        admin_username: '',
        admin_password: '',
        contact_email: '',
        max_kitchens: 20,
      });
      onRefresh();
    } catch (err) {
      setCreateError(err.message || 'Failed to create hotel organization');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (hotel) => {
    const nextStatus = hotel.status === 'active' ? 'suspended' : 'active';
    try {
      await api.updateHotel(hotel.id, { status: nextStatus });
      toast.success(`Hotel status changed to ${nextStatus}`);
      onRefresh();
    } catch (err) {
      toast.error(`Error updating hotel status: ${err.message}`);
    }
  };

  const handleUpdateHotel = async (e) => {
    e.preventDefault();
    if (!editModalHotel) return;
    setEditing(true);
    setEditError('');
    setEditSuccess('');
    try {
      await api.updateHotel(editModalHotel.id, editFormData);
      setEditSuccess('Hotel details updated successfully!');
      toast.success('Hotel details updated successfully!');
      setTimeout(() => {
        setEditModalHotel(null);
        setEditSuccess('');
        onRefresh();
      }, 1000);
    } catch (err) {
      setEditError(err.message || 'Failed to update hotel details');
      toast.error(err.message || 'Failed to update hotel details');
    } finally {
      setEditing(false);
    }
  };

  const handleDeleteHotel = async (hotel) => {
    if (
      !window.confirm(
        `Are you sure you want to permanently delete hotel "${hotel.name}"?\nAll associated kitchen branches and incident records will be deleted.`
      )
    ) {
      return;
    }
    try {
      await api.deleteHotel(hotel.id);
      toast.success(`Hotel "${hotel.name}" deleted successfully`);
      onRefresh();
    } catch (err) {
      toast.error(`Delete error: ${err.message}`);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetModalHotel) return;
    setResetting(true);
    setResetError('');
    setResetSuccess('');
    try {
      await api.resetHotelPassword(resetModalHotel.id, newPassword);
      const msg = `Password updated successfully for ${resetModalHotel.admin_username || resetModalHotel.name}`;
      setResetSuccess(msg);
      toast.success(msg);
      setTimeout(() => {
        setResetModalHotel(null);
        setNewPassword('');
        setResetSuccess('');
      }, 1500);
    } catch (err) {
      setResetError(err.message || 'Failed to update password');
      toast.error(err.message || 'Failed to update password');
    } finally {
      setResetting(false);
    }
  };

  const filteredHotels = hotels.filter((h) => {
    const q = search.toLowerCase();
    return (
      h.name?.toLowerCase().includes(q) ||
      h.slug?.toLowerCase().includes(q) ||
      h.admin_username?.toLowerCase().includes(q) ||
      h.id?.toLowerCase().includes(q)
    );
  });

  const totalKitchens = hotels.reduce((sum, h) => sum + (h.kitchen_count || 0), 0);
  const totalOnline = hotels.reduce((sum, h) => sum + (h.online_count || 0), 0);

  return (
    <div className="space-y-6">
      {/* Top Banner / Metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-muted-foreground" />
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Hotels &amp; Endpoints Directory
            </h2>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage hotel tenants, vanity portal URLs (/:hotel-slug), and dedicated hotel credentials.
          </p>
        </div>

        <Button
          onClick={() => {
            setCreateError('');
            setShowCreateModal(true);
          }}
        >
          <Plus className="h-4 w-4" />
          <span>Provision New Hotel</span>
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card size="sm" className="flex-row items-center justify-between p-4">
          <div>
            <CardDescription className="text-xs font-medium">
              Registered Hotels
            </CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums mt-1">
              {hotels.length}
            </CardTitle>
          </div>
          <div className="h-9 w-9 rounded-md bg-muted border border-border flex items-center justify-center text-muted-foreground shrink-0">
            <Building2 className="h-4 w-4" />
          </div>
        </Card>

        <Card size="sm" className="flex-row items-center justify-between p-4">
          <div>
            <CardDescription className="text-xs font-medium">
              Total Kitchen Branches
            </CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums mt-1">
              {totalKitchens}
            </CardTitle>
          </div>
          <div className="h-9 w-9 rounded-md bg-muted border border-border flex items-center justify-center text-muted-foreground shrink-0">
            <Server className="h-4 w-4" />
          </div>
        </Card>

        <Card size="sm" className="flex-row items-center justify-between p-4">
          <div>
            <CardDescription className="text-xs font-medium">
              Active Online Nodes
            </CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums mt-1">
              {totalOnline}
            </CardTitle>
          </div>
          <div className="h-9 w-9 rounded-md bg-muted border border-border flex items-center justify-center text-muted-foreground shrink-0">
            <ShieldCheck className="h-4 w-4" />
          </div>
        </Card>
      </div>

      {/* Filter / Search Bar */}
      <div className="relative flex items-center">
        <Search className="absolute left-3 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by hotel name, slug (e.g. /grand-hotel), or admin username..."
          className="pl-9 pr-14 h-9"
        />
        {search && (
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setSearch('')}
            className="absolute right-1.5"
          >
            Clear
          </Button>
        )}
      </div>

      {/* Hotels Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredHotels.length === 0 ? (
          <Card className="col-span-full py-16 text-center items-center justify-center border-dashed">
            <Building2 className="h-9 w-9 text-muted-foreground mx-auto mb-2" />
            <div className="text-sm font-semibold text-foreground">No Hotels Found</div>
            <div className="text-xs text-muted-foreground mt-1">
              {search ? 'Try clearing your search query.' : 'Click "Provision New Hotel" to register your first hotel brand.'}
            </div>
          </Card>
        ) : (
          filteredHotels.map((hotel) => {
            const portalUrl = `${originUrl}/${hotel.slug}`;
            const isSuspended = hotel.status === 'suspended';

            return (
              <Card
                key={hotel.id}
                className={`justify-between p-5 ${
                  isSuspended ? 'border-rose-500/30 bg-rose-500/5' : 'hover:border-zinc-700'
                }`}
              >
                <div className="space-y-4">
                  {/* Header */}
                  <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full shrink-0 ${
                            isSuspended
                              ? 'bg-rose-500'
                              : hotel.online_count > 0
                              ? 'bg-emerald-500'
                              : 'bg-muted-foreground'
                          }`}
                        />
                        <CardTitle className="text-sm font-semibold truncate" title={hotel.name}>
                          {hotel.name}
                        </CardTitle>
                      </div>
                      <CardDescription className="text-xs truncate">
                        ID: {hotel.id}
                      </CardDescription>
                    </div>

                    <CardAction className="m-0 shrink-0">
                      <Badge variant={isSuspended ? 'destructive' : 'outline'} className="capitalize">
                        {hotel.status}
                      </Badge>
                    </CardAction>
                  </CardHeader>

                  <CardContent className="space-y-3">
                    {/* Client Endpoint Handle Pill */}
                    <div className="p-2.5 rounded-lg bg-muted/40 border border-border flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-muted-foreground shrink-0">Endpoint:</span>
                        <span className="text-foreground font-medium truncate select-all">
                          /{hotel.slug}
                        </span>
                      </div>

                      <Button
                        variant="outline"
                        size="xs"
                        onClick={(e) => handleCopyLink(hotel.slug, e)}
                        title="Copy client login link to provide to hotel owner"
                        className="shrink-0"
                      >
                        {copiedSlug === hotel.slug ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy Link</span>
                          </>
                        )}
                      </Button>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-muted/40 border border-border text-xs">
                      <div>
                        <span className="text-muted-foreground block text-[11px]">Kitchen Branches</span>
                        <span className="font-medium text-foreground block mt-0.5 tabular-nums">
                          {hotel.kitchen_count} of {hotel.max_kitchens || 20} ({hotel.online_count} online)
                        </span>
                      </div>

                      <div>
                        <span className="text-muted-foreground block text-[11px]">Owner Username</span>
                        <span className="font-medium text-foreground block mt-0.5 truncate" title={`Sign in with username: ${hotel.admin_username || hotel.slug}`}>
                          {hotel.admin_username || hotel.slug}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </div>

                {/* Actions Toolbar */}
                <CardFooter className="mt-4 pt-4 border-t border-border flex items-center justify-between gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditModalHotel(hotel);
                      setEditFormData({
                        company_name: hotel.name,
                        contact_email: hotel.contact_email || '',
                        max_kitchens: hotel.max_kitchens || 20,
                      });
                      setEditError('');
                      setEditSuccess('');
                    }}
                    className="flex-1"
                    title="Edit hotel details and kitchen quotas"
                  >
                    <Settings className="h-3.5 w-3.5 text-zinc-400" />
                    <span>Edit Quota</span>
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="icon-sm" title="More Options">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuLabel>Hotel Management</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => {
                          setResetModalHotel(hotel);
                          setNewPassword('');
                          setResetError('');
                          setResetSuccess('');
                        }}
                      >
                        <KeyRound className="h-4 w-4 text-zinc-400" />
                        <span>Reset Password</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleToggleStatus(hotel)}>
                        <Power className="h-4 w-4 text-zinc-400" />
                        <span>{isSuspended ? 'Activate Hotel' : 'Suspend Access'}</span>
                      </DropdownMenuItem>
                      {hotel.id !== 'OWN-DEFAULT-SYSTEM' && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => handleDeleteHotel(hotel)}
                          >
                            <Trash2 className="h-4 w-4" />
                            <span>Delete Hotel</span>
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardFooter>
              </Card>
            );
          })
        )}
      </div>

      {/* Modal: Provision New Hotel (Dialog) */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <DialogTitle>Provision New Hotel Brand</DialogTitle>
            </div>
            <DialogDescription>
              Create a new client hotel tenant, vanity endpoint, and credentials.
            </DialogDescription>
          </DialogHeader>

          {createError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{createError}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleCreateHotel} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="company-name">
                Hotel Company / Brand Name
              </Label>
              <Input
                id="company-name"
                type="text"
                required
                placeholder="Enter hotel company or brand name"
                value={formData.company_name}
                onChange={handleNameChange}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hotel-slug">
                Vanity URL Slug
              </Label>
              <div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
                <span className="text-muted-foreground text-xs select-none truncate max-w-full">{originUrl}/</span>
                <Input
                  id="hotel-slug"
                  type="text"
                  required
                  placeholder="hotel-endpoint-slug"
                  value={formData.slug}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      slug: e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9-]/g, ''),
                    })
                  }
                />
              </div>
              <span className="text-xs text-muted-foreground mt-0.5 block">
                This hotel will manage all its branches at this link.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="admin-username">
                  Hotel Admin Username
                </Label>
                <Input
                  id="admin-username"
                  type="text"
                  required
                  placeholder="admin_username"
                  value={formData.admin_username}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      admin_username: e.target.value.trim(),
                    })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="admin-password">
                  Initial Password
                </Label>
                <Input
                  id="admin-password"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={formData.admin_password}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      admin_password: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="contact-email">
                  Contact Email (Optional)
                </Label>
                <Input
                  id="contact-email"
                  type="email"
                  placeholder="manager@hotel.com"
                  value={formData.contact_email}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      contact_email: e.target.value,
                    })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="max-kitchens">
                  Max Kitchen Branches
                </Label>
                <Input
                  id="max-kitchens"
                  type="number"
                  min="1"
                  max="100"
                  value={formData.max_kitchens}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      max_kitchens: e.target.value,
                    })
                  }
                  className="tabular-nums"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-border flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowCreateModal(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="default"
                size="sm"
                disabled={creating}
              >
                {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{creating ? 'Creating...' : 'Create Hotel Organization'}</span>
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Reset Hotel Admin Password (shadcn/ui Dialog) */}
      <Dialog open={Boolean(resetModalHotel)} onOpenChange={(open) => !open && setResetModalHotel(null)}>
        {resetModalHotel && (
          <DialogContent className="max-w-sm">
            <DialogHeader className="pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-zinc-300" />
                <DialogTitle className="text-sm font-bold text-white">Reset Hotel Password</DialogTitle>
              </div>
              <DialogDescription className="text-xs text-zinc-400 pt-1">
                Set a new access password for <strong className="text-white">{resetModalHotel.name}</strong> (Username: <code className="text-zinc-200">{resetModalHotel.admin_username || resetModalHotel.slug}</code>).
              </DialogDescription>
            </DialogHeader>

            {resetError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{resetError}</AlertDescription>
              </Alert>
            )}

            {resetSuccess && (
              <Alert variant="success">
                <CheckCircle2 className="h-4 w-4" />
                <AlertDescription>{resetSuccess}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleResetPassword} className="space-y-3 text-xs">
              <div className="space-y-1">
                <Label htmlFor="new-hotel-password">
                  New Password
                </Label>
                <Input
                  id="new-hotel-password"
                  type="password"
                  required
                  placeholder="Minimum 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="font-mono"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setResetModalHotel(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="default"
                  size="sm"
                  disabled={resetting}
                >
                  {resetting && <Loader2 className="h-3 w-3 animate-spin" />}
                  <span>{resetting ? 'Updating...' : 'Save Password'}</span>
                </Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>

      {/* Modal: Edit Hotel Details & Quotas (shadcn/ui Dialog) */}
      <Dialog open={Boolean(editModalHotel)} onOpenChange={(open) => !open && setEditModalHotel(null)}>
        {editModalHotel && (
          <DialogContent className="max-w-md">
            <DialogHeader className="pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-zinc-300" />
                <DialogTitle className="text-sm font-bold text-white">Edit Hotel Settings &amp; Quotas</DialogTitle>
              </div>
              <DialogDescription className="text-xs text-zinc-400 pt-1">
                Configure parameters for <strong className="text-white">{editModalHotel.name}</strong> (Endpoint: <code className="text-zinc-200">/{editModalHotel.slug}</code>).
              </DialogDescription>
            </DialogHeader>

            {editError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{editError}</AlertDescription>
              </Alert>
            )}

            {editSuccess && (
              <Alert variant="success">
                <CheckCircle2 className="h-4 w-4" />
                <AlertDescription>{editSuccess}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleUpdateHotel} className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <Label htmlFor="edit-company-name">
                  Hotel Company Name
                </Label>
                <Input
                  id="edit-company-name"
                  type="text"
                  required
                  value={editFormData.company_name}
                  onChange={(e) => setEditFormData({ ...editFormData, company_name: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="edit-contact-email">
                  Contact / Notifications Email
                </Label>
                <Input
                  id="edit-contact-email"
                  type="email"
                  value={editFormData.contact_email}
                  onChange={(e) => setEditFormData({ ...editFormData, contact_email: e.target.value })}
                  placeholder="admin@hotel.com"
                  className="font-mono"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="edit-max-kitchens">
                  Max Kitchen Appliances Allowed
                </Label>
                <Input
                  id="edit-max-kitchens"
                  type="number"
                  min="1"
                  max="100"
                  required
                  value={editFormData.max_kitchens}
                  onChange={(e) => setEditFormData({ ...editFormData, max_kitchens: Number(e.target.value) })}
                  className="font-mono"
                />
                <span className="text-[10px] text-zinc-500 block mt-0.5">
                  Limits the maximum number of edge kitchen computers this hotel can pair.
                </span>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditModalHotel(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="default"
                  size="sm"
                  disabled={editing}
                >
                  {editing && <Loader2 className="h-3 w-3 animate-spin" />}
                  <span>{editing ? 'Saving...' : 'Save Settings'}</span>
                </Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
