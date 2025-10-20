'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from '@/components/toast';

type TeamMember = {
  userId: string;
  email: string;
  role: string;
  isActiveUser: boolean;
};

type PendingInvite = {
  email: string;
  invitedAt: string;
  invitedBy: string;
};

const isInviteExpired = (invitedAt: string): boolean => {
  const inviteDate = new Date(invitedAt);
  const now = new Date();
  const diffDays =
    (now.getTime() - inviteDate.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays > 3;
};

type TenantPlan = {
  id: string;
  name: string;
  slug: string;
  isTeamPlan: boolean;
  isEnterprisePlan: boolean;
};

export function TeamManagementCard({
  tenantId,
  currentUserId,
}: {
  tenantId: string;
  currentUserId: string;
}) {
  const [isLoading, setIsLoading] = useState(true);
  const [tenant, setTenant] = useState<TenantPlan | null>(null);
  const [activeUsers, setActiveUsers] = useState<TeamMember[]>([]);
  const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([]);
  const [seatsUsed, setSeatsUsed] = useState(0);
  const [totalSeats, setTotalSeats] = useState<number | null>(null);
  const [canInvite, setCanInvite] = useState(false);

  const [inviteEmail, setInviteEmail] = useState('');
  const [isInviting, setIsInviting] = useState(false);
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [inviteDialogEmail, setInviteDialogEmail] = useState('');

  const [showRemoveDialog, setShowRemoveDialog] = useState(false);
  const [userToRemove, setUserToRemove] = useState<TeamMember | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  const [showRevokeDialog, setShowRevokeDialog] = useState(false);
  const [inviteToRevoke, setInviteToRevoke] = useState<PendingInvite | null>(
    null,
  );
  const [isRevoking, setIsRevoking] = useState(false);

  const [isResending, setIsResending] = useState(false);

  const loadTeamData = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/tenant/team?tenantId=${tenantId}`);
      if (!response.ok) {
        throw new Error('Failed to load team data');
      }

      const data = await response.json();
      setTenant(data.tenant);
      setActiveUsers(data.activeUsers);
      setPendingInvites(data.pendingInvites);
      setSeatsUsed(data.seatsUsed);
      setTotalSeats(data.totalSeats);
      setCanInvite(data.canInvite);
    } catch (error) {
      toast({
        type: 'error',
        description: 'Failed to load team data',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTeamData();
  }, [tenantId]);

  const handleInviteUser = async () => {
    if (!inviteEmail || !inviteEmail.includes('@')) {
      toast({
        type: 'error',
        description: 'Please enter a valid email address',
      });
      return;
    }

    console.log('[TeamManagement] Inviting user:', inviteEmail);
    setIsInviting(true);
    try {
      const response = await fetch('/api/tenant/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          email: inviteEmail,
          action: 'invite',
        }),
      });

      console.log('[TeamManagement] Response status:', response.status);
      const data = await response.json();
      console.log('[TeamManagement] Response data:', data);

      if (!response.ok) {
        const errorMessage =
          data.message || data.cause || data.error || 'Failed to invite user';
        console.error('[TeamManagement] API error:', errorMessage);
        throw new Error(errorMessage);
      }

      console.log('[TeamManagement] Invite successful');
      setInviteDialogEmail(inviteEmail);
      setShowInviteDialog(true);
      setInviteEmail('');
      await loadTeamData();
    } catch (error) {
      console.error('[TeamManagement] Error inviting user:', error);
      toast({
        type: 'error',
        description:
          error instanceof Error ? error.message : 'Failed to invite user',
      });
    } finally {
      console.log('[TeamManagement] Resetting inviting state');
      setIsInviting(false);
    }
  };

  const handleRemoveUser = async () => {
    if (!userToRemove) return;

    setIsRemoving(true);
    try {
      const response = await fetch('/api/tenant/team', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          userId: userToRemove.userId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.cause || 'Failed to remove user');
      }

      toast({
        type: 'success',
        description: `${userToRemove.email} has been removed from the organization`,
      });

      setShowRemoveDialog(false);
      setUserToRemove(null);
      await loadTeamData();
    } catch (error) {
      toast({
        type: 'error',
        description:
          error instanceof Error ? error.message : 'Failed to remove user',
      });
    } finally {
      setIsRemoving(false);
    }
  };

  const handleRevokeInvite = async () => {
    if (!inviteToRevoke) return;

    console.log('[TeamManagement] Revoking invite for:', inviteToRevoke.email);
    setIsRevoking(true);
    try {
      const response = await fetch('/api/tenant/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          email: inviteToRevoke.email,
          action: 'revoke',
        }),
      });

      console.log('[TeamManagement] Revoke response status:', response.status);
      const data = await response.json();
      console.log('[TeamManagement] Revoke response data:', data);

      if (!response.ok) {
        const errorMessage =
          data.error || data.cause || 'Failed to revoke invite';
        console.error('[TeamManagement] Revoke error:', errorMessage);
        throw new Error(errorMessage);
      }

      console.log('[TeamManagement] Revoke successful');
      toast({
        type: 'success',
        description: `Invite to ${inviteToRevoke.email} has been revoked`,
      });

      setShowRevokeDialog(false);
      setInviteToRevoke(null);
      await loadTeamData();
    } catch (error) {
      console.error('[TeamManagement] Error revoking invite:', error);
      toast({
        type: 'error',
        description:
          error instanceof Error ? error.message : 'Failed to revoke invite',
      });
    } finally {
      console.log('[TeamManagement] Resetting revoking state');
      setIsRevoking(false);
    }
  };

  const handleResendInvite = async (email: string) => {
    setIsResending(true);
    try {
      // First revoke the old invite
      await fetch('/api/tenant/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          email,
          action: 'revoke',
        }),
      });

      // Then send a new invite
      const response = await fetch('/api/tenant/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          email,
          action: 'invite',
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.cause || 'Failed to resend invite');
      }

      toast({
        type: 'success',
        description: `Invite resent to ${email}`,
      });

      await loadTeamData();
    } catch (error) {
      toast({
        type: 'error',
        description:
          error instanceof Error ? error.message : 'Failed to resend invite',
      });
    } finally {
      setIsResending(false);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-muted-foreground">Loading team data...</p>
        </CardContent>
      </Card>
    );
  }

  // Show upgrade CTA if no plan
  if (tenant && !tenant.isTeamPlan && !tenant.isEnterprisePlan) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Team Management</CardTitle>
          <CardDescription>
            Invite and manage users in your organization
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-6 border rounded-lg bg-muted/50 text-center space-y-4">
            <p className="text-lg font-medium">
              Want to add more users to Storyshift?
            </p>
            <p className="text-sm text-muted-foreground">
              Upgrade to a Team or Enterprise plan today to collaborate with
              your team!
            </p>
            <Button
              onClick={() =>
                toast({
                  type: 'success',
                  description: 'Upgrade feature coming soon!',
                })
              }
            >
              Upgrade Plan
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Team Management</CardTitle>
          <CardDescription>
            Invite and manage users in your organization
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Seat counter */}
          <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
            <div>
              <p className="text-sm font-medium">Seats Used</p>
              <p className="text-xs text-muted-foreground">
                Active users and pending invites
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold">
                {seatsUsed}
                {totalSeats !== null && ` / ${totalSeats}`}
              </p>
              {totalSeats === null && (
                <p className="text-xs text-muted-foreground">Unlimited</p>
              )}
            </div>
          </div>

          {/* Invite user form */}
          <div className="space-y-3 p-4 border rounded-lg">
            <Label htmlFor="inviteEmail">Invite User</Label>
            <div className="flex gap-2">
              <Input
                id="inviteEmail"
                type="email"
                placeholder="email@example.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && canInvite) {
                    handleInviteUser();
                  }
                }}
                disabled={!canInvite || isInviting}
              />
              <Button
                type="button"
                onClick={handleInviteUser}
                disabled={!canInvite || isInviting || !inviteEmail}
              >
                {isInviting ? 'Inviting...' : 'Invite User'}
              </Button>
            </div>
            {!canInvite && (
              <p className="text-sm text-destructive">
                All seats are currently in use. Remove users or upgrade your
                plan to invite more members.
              </p>
            )}
          </div>

          {/* Active users list */}
          <div className="space-y-3">
            <Label>Current Members ({activeUsers.length})</Label>
            <div className="space-y-2">
              {activeUsers.map((member) => (
                <div
                  key={member.userId}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex-1">
                    <p className="font-medium">{member.email}</p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {member.role}
                    </p>
                  </div>
                  {member.userId !== currentUserId &&
                    member.role !== 'admin' && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setUserToRemove(member);
                          setShowRemoveDialog(true);
                        }}
                      >
                        Remove
                      </Button>
                    )}
                  {member.userId === currentUserId && (
                    <span className="text-xs text-muted-foreground px-3">
                      You
                    </span>
                  )}
                  {member.role === 'admin' &&
                    member.userId !== currentUserId && (
                      <span className="text-xs text-muted-foreground px-3">
                        Admin
                      </span>
                    )}
                </div>
              ))}
            </div>
          </div>

          {/* Pending invites */}
          {pendingInvites.length > 0 && (
            <div className="space-y-3">
              <Label>Pending Invites ({pendingInvites.length})</Label>
              <div className="space-y-2">
                {pendingInvites.map((invite) => {
                  const expired = isInviteExpired(invite.invitedAt);
                  return (
                    <div
                      key={invite.email}
                      className={`flex items-center justify-between p-3 border rounded-lg ${
                        expired
                          ? 'bg-destructive/10 border-destructive/30'
                          : 'bg-muted/30'
                      }`}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{invite.email}</p>
                          {expired && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-destructive/20 text-destructive font-medium">
                              Expired
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Invited{' '}
                          {new Date(invite.invitedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {expired ? (
                          <>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleResendInvite(invite.email)}
                              disabled={isResending}
                            >
                              {isResending ? 'Resending...' : 'Resend'}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setInviteToRevoke(invite);
                                setShowRevokeDialog(true);
                              }}
                              disabled={isResending}
                            >
                              Delete
                            </Button>
                          </>
                        ) : (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setInviteToRevoke(invite);
                              setShowRevokeDialog(true);
                            }}
                          >
                            Revoke
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Invite success dialog */}
      <AlertDialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>User Invited!</AlertDialogTitle>
            <AlertDialogDescription>
              {inviteDialogEmail} has been invited to your organization! They
              will receive an invitation to join.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction>OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Remove user confirmation dialog */}
      <AlertDialog open={showRemoveDialog} onOpenChange={setShowRemoveDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove User?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove {userToRemove?.email} from the
              organization? They will immediately lose access to the platform.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRemoving}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRemoveUser} disabled={isRemoving}>
              {isRemoving ? 'Removing...' : 'Remove User'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Revoke invite confirmation dialog */}
      <AlertDialog open={showRevokeDialog} onOpenChange={setShowRevokeDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke Invite?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to revoke the invitation to{' '}
              {inviteToRevoke?.email}?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRevoking}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRevokeInvite}
              disabled={isRevoking}
            >
              {isRevoking ? 'Revoking...' : 'Revoke Invite'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
