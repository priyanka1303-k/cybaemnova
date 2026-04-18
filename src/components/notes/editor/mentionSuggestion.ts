import { ReactRenderer } from '@tiptap/react';
import tippy, { Instance } from 'tippy.js';
import { MentionableUser } from '@/hooks/useMentionableUsers';
import MentionList, { MentionListRef } from './MentionList';

export const buildMentionSuggestion = (getUsers: () => MentionableUser[]) => ({
  items: ({ query }: { query: string }) => {
    const q = query.toLowerCase();
    return getUsers()
      .filter(u =>
        (u.full_name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q),
      )
      .slice(0, 8);
  },
  render: () => {
    let component: ReactRenderer<MentionListRef> | null = null;
    let popup: Instance[] = [];

    return {
      onStart: (props: any) => {
        component = new ReactRenderer(MentionList, { props, editor: props.editor });
        if (!props.clientRect) return;
        popup = tippy('body', {
          getReferenceClientRect: props.clientRect,
          appendTo: () => document.body,
          content: component.element,
          showOnCreate: true,
          interactive: true,
          trigger: 'manual',
          placement: 'bottom-start',
        });
      },
      onUpdate: (props: any) => {
        component?.updateProps(props);
        if (!props.clientRect) return;
        popup[0]?.setProps({ getReferenceClientRect: props.clientRect });
      },
      onKeyDown: (props: any) => {
        if (props.event.key === 'Escape') {
          popup[0]?.hide();
          return true;
        }
        return component?.ref?.onKeyDown?.(props) ?? false;
      },
      onExit: () => {
        popup[0]?.destroy();
        component?.destroy();
      },
    };
  },
});
