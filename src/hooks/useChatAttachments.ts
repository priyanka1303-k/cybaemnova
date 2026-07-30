import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { createSignedUrl } from '@/lib/storage/signedUrl';

export interface ChatAttachment {
  id: string;
  message_id: string;
  room_id: string;
  file_name: string;
  file_url: string;
  file_type: string | null;
  file_size: number | null;
  uploaded_by: string;
  created_at: string;
}

export const useChatAttachments = (roomId: string | null) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const uploadFile = useMutation({
    mutationFn: async (file: File): Promise<{ url: string; name: string; type: string; size: number }> => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');
      if (!roomId) throw new Error('No room selected');

      // Generate unique file path
      const fileExt = file.name.split('.').pop();
      const fileName = `${roomId}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;

      // Upload to storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('chat-attachments')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // chat-attachments is a private bucket — mint a long-lived signed URL
      const signedUrl = await createSignedUrl('chat-attachments', fileName);
      if (!signedUrl) throw new Error('Could not generate a link for the uploaded file');

      return {
        url: signedUrl,
        name: file.name,
        type: file.type,
        size: file.size,
      };
    },
    onError: (error: Error) => {
      toast({
        title: 'Upload failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const saveAttachment = useMutation({
    mutationFn: async (data: {
      messageId: string;
      fileName: string;
      fileUrl: string;
      fileType: string;
      fileSize: number;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');
      if (!roomId) throw new Error('No room selected');

      const { error } = await supabase.from('chat_attachments').insert({
        message_id: data.messageId,
        room_id: roomId,
        file_name: data.fileName,
        file_url: data.fileUrl,
        file_type: data.fileType,
        file_size: data.fileSize,
        uploaded_by: userData.user.id,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat_messages', roomId] });
    },
  });

  return { uploadFile, saveAttachment };
};
