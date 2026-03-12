import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { useNotifications } from '@/hooks/useNotifications';
import { formatDistanceToNow } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useNavigate } from 'react-router-dom';

export const NotificationBell = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const navigate = useNavigate();

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'task_assigned': return '📋';
      case 'task_updated': return '🔄';
      case 'task_overdue': return '⏰';
      case 'task_deadline': return '⚡';
      case 'task_comment': return '💬';
      case 'lead_assigned': return '👤';
      case 'deal_updated': return '📊';
      case 'sla_warning': return '⚠️';
      case 'sla_breach': return '🚨';
      case 'wrong_commitment': return '❌';
      case 'target_met': return '🎉';
      case 'purchase_approved': return '🛒';
      case 'hr_update': return '👥';
      case 'reminder': return '🔔';
      default: return '📢';
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs bg-destructive">
              {unreadCount > 9 ? '9+' : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="flex items-center justify-between px-3 py-2">
          <span className="font-semibold">Notifications</span>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="text-xs h-auto py-1"
                onClick={() => markAllAsRead.mutate()}
              >
                Mark all read
              </Button>
            )}
          </div>
        </div>
        <DropdownMenuSeparator />
        <ScrollArea className="h-[300px]">
          {notifications.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground">
              No notifications yet
            </div>
          ) : (
            notifications.slice(0, 20).map((notif: any) => (
              <DropdownMenuItem
                key={notif.id}
                className={`flex flex-col items-start gap-1 p-3 cursor-pointer ${
                  !notif.is_read ? 'bg-muted/50' : ''
                }`}
                onClick={() => !notif.is_read && markAsRead.mutate(notif.id)}
              >
                <div className="flex items-center gap-2 w-full">
                  <span>{getNotificationIcon(notif.notification_type)}</span>
                  <span className="font-medium text-sm flex-1">{notif.title}</span>
                  {notif.priority === 'high' && (
                    <Badge variant="destructive" className="text-[10px] px-1 py-0">!</Badge>
                  )}
                  {!notif.is_read && (
                    <div className="h-2 w-2 rounded-full bg-primary" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {notif.message}
                </p>
                <div className="flex items-center gap-2">
                  {notif.module_source && notif.module_source !== 'general' && (
                    <Badge variant="outline" className="text-[10px] px-1 py-0 capitalize">
                      {notif.module_source}
                    </Badge>
                  )}
                  <span className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(notif.created_at), { addSuffix: true })}
                  </span>
                </div>
              </DropdownMenuItem>
            ))
          )}
        </ScrollArea>
        <DropdownMenuSeparator />
        <div className="p-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-xs"
            onClick={() => navigate('/notifications')}
          >
            View All Notifications
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
