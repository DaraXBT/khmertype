'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

interface CommandMenuItem {
  id: string;
  label: string;
  shortcut?: string;
  group?: string;
  action: () => void;
}

interface CommandMenuProps {
  open: boolean;
  onClose: () => void;
  items: Array<CommandMenuItem>;
}

export default function CommandMenu({ open, onClose, items }: CommandMenuProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const filteredItems = useMemo(
    () => items.filter((item) => item.label.toLowerCase().includes(query.toLowerCase())),
    [items, query],
  );

  const groupedItems = useMemo(() => {
    const groups = new Map<string, CommandMenuItem[]>();
    for (const item of filteredItems) {
      const group = item.group ?? 'Other';
      const list = groups.get(group) ?? [];
      list.push(item);
      groups.set(group, list);
    }
    return groups;
  }, [filteredItems]);

  const flatItems = filteredItems;
  const activeId = flatItems[selectedIndex]?.id;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) dialog.showModal();
      setQuery('');
      setSelectedIndex(0);
      const timer = window.setTimeout(() => {
        searchRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }

    if (dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => onClose();
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  function runItem(item: CommandMenuItem) {
    item.action();
    onClose();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((index) => Math.min(index + 1, Math.max(flatItems.length - 1, 0)));
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((index) => Math.max(index - 1, 0));
      return;
    }

    if (e.key === 'Enter' && flatItems[selectedIndex]) {
      e.preventDefault();
      runItem(flatItems[selectedIndex]);
    }
  }

  let itemIndex = 0;

  return (
    <dialog
      ref={dialogRef}
      style={{ width: '100%', maxWidth: '30rem' }}
      aria-label="Command menu"
    >
      <div className="history-header">
        <input
          ref={searchRef}
          type="text"
          placeholder="Search commands..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          className="command-search"
          role="combobox"
          aria-expanded="true"
          aria-controls="command-listbox"
          aria-activedescendant={activeId ? `command-${activeId}` : undefined}
        />
      </div>

      <div id="command-listbox" role="listbox" className="command-list" aria-label="Commands">
        {flatItems.length === 0 ? (
          <p className="command-empty">
            No commands found
          </p>
        ) : (
          [...groupedItems.entries()].map(([group, groupItems]) => (
            <div key={group} className="command-group">
              <div className="command-group-label">{group}</div>
              {groupItems.map((item) => {
                const index = itemIndex++;
                const selected = index === selectedIndex;
                return (
                  <button
                    key={item.id}
                    id={`command-${item.id}`}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => runItem(item)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={selected ? 'command-item command-item-selected' : 'command-item'}
                  >
                    <span>{item.label}</span>
                    {item.shortcut && (
                      <kbd className="command-kbd">
                        {item.shortcut}
                      </kbd>
                    )}
                  </button>
                );
              })}
            </div>
          ))
        )}
      </div>
    </dialog>
  );
}