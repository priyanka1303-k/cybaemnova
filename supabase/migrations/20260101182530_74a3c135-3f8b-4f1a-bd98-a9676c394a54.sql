-- Create security definer function to check chat room participation
CREATE OR REPLACE FUNCTION public.is_chat_participant(_user_id uuid, _room_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.chat_participants
    WHERE user_id = _user_id
      AND room_id = _room_id
  )
$$;

-- Create security definer function to check if user is admin of a room
CREATE OR REPLACE FUNCTION public.is_chat_room_admin(_user_id uuid, _room_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.chat_participants
    WHERE user_id = _user_id
      AND room_id = _room_id
      AND is_admin = true
  )
$$;

-- Drop existing broken policies on chat_participants
DROP POLICY IF EXISTS "Room admins can manage participants" ON public.chat_participants;
DROP POLICY IF EXISTS "Users can view participants in their rooms" ON public.chat_participants;

-- Create new fixed policies for chat_participants
CREATE POLICY "Users can view participants in their rooms"
ON public.chat_participants
FOR SELECT
USING (
  user_id = auth.uid() 
  OR public.is_chat_participant(auth.uid(), room_id)
  OR public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Room admins can add participants"
ON public.chat_participants
FOR INSERT
WITH CHECK (
  public.is_chat_room_admin(auth.uid(), room_id)
  OR public.has_role(auth.uid(), 'admin')
  OR user_id = auth.uid()
);

CREATE POLICY "Room admins can update participants"
ON public.chat_participants
FOR UPDATE
USING (
  public.is_chat_room_admin(auth.uid(), room_id)
  OR public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Room admins can remove participants"
ON public.chat_participants
FOR DELETE
USING (
  public.is_chat_room_admin(auth.uid(), room_id)
  OR public.has_role(auth.uid(), 'admin')
);

-- Fix chat_rooms policies that might also have issues
DROP POLICY IF EXISTS "Users can view rooms they participate in" ON public.chat_rooms;
DROP POLICY IF EXISTS "Participants can update rooms" ON public.chat_rooms;

CREATE POLICY "Users can view rooms they participate in"
ON public.chat_rooms
FOR SELECT
USING (
  public.is_chat_participant(auth.uid(), id)
  OR public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Room admins can update rooms"
ON public.chat_rooms
FOR UPDATE
USING (
  public.is_chat_room_admin(auth.uid(), id)
  OR public.has_role(auth.uid(), 'admin')
);

-- Fix chat_messages policies
DROP POLICY IF EXISTS "Users can view messages in their rooms" ON public.chat_messages;

CREATE POLICY "Users can view messages in their rooms"
ON public.chat_messages
FOR SELECT
USING (
  public.is_chat_participant(auth.uid(), room_id)
  OR public.has_role(auth.uid(), 'admin')
);