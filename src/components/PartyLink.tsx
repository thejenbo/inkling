import * as stylex from '@stylexjs/stylex';
import { useEffect, useState } from 'react';
import { Button, TextInput } from 'themis-ds';
import { spacing } from 'themis-ds/tokens/spacing.stylex';

/** Figma lobby link row: the party link in a read-only field, and a "copy" button. */
export function PartyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(id);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Clipboard access can be refused; the link stays selectable in the field.
    }
  };

  return (
    <div {...stylex.props(styles.row)}>
      <TextInput label="party link" value={url} isReadOnly xstyle={styles.field} data-testid="lobby-link" />
      <Button size="medium" onPress={copy} data-testid="lobby-copy">
        {copied ? 'copied!' : 'copy'}
      </Button>
    </div>
  );
}

const styles = stylex.create({
  row: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: spacing.xs,
    width: '100%',
  },
  field: { flexGrow: 1, flexBasis: 0, minWidth: 0 },
});
