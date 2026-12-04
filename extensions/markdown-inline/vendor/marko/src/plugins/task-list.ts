import { listItemSchema } from '@milkdown/kit/preset/commonmark';
import type { Node as PmNode } from '@milkdown/kit/prose/model';
import type { EditorState, Transaction } from '@milkdown/kit/prose/state';
import { $view } from '@milkdown/kit/utils';

const LIST_ITEM = 'list_item';

interface ListItemRef {
  pos: number;
  node: PmNode;
}

function selectedListItems(state: EditorState): ListItemRef[] {
  const { from, to, $from } = state.selection;

  if (from === to) {
    for (let depth = $from.depth; depth > 0; depth--) {
      const node = $from.node(depth);
      if (node.type.name === LIST_ITEM) {
        return [{ pos: $from.before(depth), node }];
      }
    }
    return [];
  }

  const items: ListItemRef[] = [];
  state.doc.nodesBetween(from, to, (node, pos) => {
    if (node.type.name === LIST_ITEM) items.push({ pos, node });
  });
  return items;
}

export function isTaskListActive(state: EditorState): boolean {
  const items = selectedListItems(state);
  return items.length > 0 && items.every((item) => item.node.attrs.checked != null);
}

export function toggleTaskList(
  state: EditorState,
  dispatch: (transaction: Transaction) => void,
): boolean {
  const items = selectedListItems(state);
  if (items.length === 0) return false;

  const convertToTasks = items.some((item) => item.node.attrs.checked == null);

  const tr = state.tr;
  for (const { pos, node } of items) {
    if (convertToTasks && node.attrs.checked != null) continue;
    tr.setNodeMarkup(pos, undefined, {
      ...node.attrs,
      checked: convertToTasks ? false : null,
    });
  }
  dispatch(tr);
  return true;
}

export const taskListView = $view(listItemSchema.node, () => {
  return (node, view, getPos) => {
    const isTask = node.attrs.checked != null;
    const li = document.createElement('li');
    li.setAttribute('data-item-type', isTask ? 'task' : 'bullet');
    if (isTask) {
      li.setAttribute('data-checked', String(node.attrs.checked));
    }

    let checkbox: HTMLInputElement | null = null;
    const contentSpan = document.createElement('span');

    if (isTask) {
      const box = document.createElement('input');
      checkbox = box;
      box.type = 'checkbox';
      box.checked = !!node.attrs.checked;
      box.contentEditable = 'false';
      box.addEventListener('change', () => {
        const pos = getPos();
        if (pos == null) return;
        const tr = view.state.tr.setNodeMarkup(pos, undefined, {
          ...node.attrs,
          checked: box.checked,
        });
        view.dispatch(tr);
      });
      li.appendChild(box);
      contentSpan.className = 'task-list-content';
    }

    li.appendChild(contentSpan);

    return {
      dom: li,
      contentDOM: contentSpan,
      update: (updatedNode: PmNode) => {
        const wasTask = isTask;
        const nowTask = updatedNode.attrs.checked != null;
        if (wasTask !== nowTask) return false;
        if (nowTask && checkbox) {
          checkbox.checked = !!updatedNode.attrs.checked;
          li.setAttribute('data-checked', String(updatedNode.attrs.checked));
        }
        node = updatedNode;
        return true;
      },
    };
  };
});
