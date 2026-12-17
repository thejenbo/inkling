import * as stylex from '@stylexjs/stylex';
import { Button, Modal } from 'themis-ds';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

interface LeavePartyModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onLeave: () => void;
}

/**
 * Confirms leaving the party (spec: Exiting). Not designed in Figma; built like the coloring page's "Want a quick
 * tour?" dialog: a small Themis Modal, a close button, and filled and outline buttons with no line above them.
 */
export function LeavePartyModal({ isOpen, onOpenChange, onLeave }: LeavePartyModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable
      size="small"
      title="Leave the party?"
      showCloseButton
      hideActionBorder
      actions={(close) => (
        <>
          <Button
            onPress={() => {
              close();
              onLeave();
            }}
            data-testid="leave-confirm"
          >
            Leave
          </Button>
          <Button variant="outline" onPress={close} data-testid="leave-cancel">
            Stay
          </Button>
        </>
      )}
    >
      <p {...stylex.props(styles.body)}>You can rejoin with the party link while it’s still going.</p>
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
