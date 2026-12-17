import * as stylex from '@stylexjs/stylex';
import { Button, Modal } from 'themis-ds';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

/**
 * Figma "Still there?": asks a player who hasn't colored for a while to say they're still here, before they drop out
 * of the party's count. It has one answer and no close button: the only way out is to answer (or color).
 */
export function StillThereModal({ isOpen, onAnswer }: { isOpen: boolean; onAnswer: () => void }) {
  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={(open) => !open && onAnswer()}
      size="small"
      title="Still there?"
      hideActionBorder
      actions={(close) => (
        <Button
          onPress={() => {
            close();
            onAnswer();
          }}
          data-testid="still-here"
        >
          Yep, still here!
        </Button>
      )}
    >
      <p {...stylex.props(styles.body)}>
        You’ve been inactive for a while. Let us know you’re still coloring so you don’t get disconnected!
      </p>
    </Modal>
  );
}

const styles = stylex.create({
  body: {
    margin: 0,
    fontFamily: fontTheme.familyBody,
    fontSize: font.sizeSm,
    lineHeight: font.lineHeightSm,
    color: color.text,
  },
});
