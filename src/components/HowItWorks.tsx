import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { spacing } from 'themis-ds/tokens/spacing.stylex';

import { HowItWorksLink } from './HowItWorksLink';
import { HowItWorksModal } from './HowItWorksModal';

/** The "how does this work?" link under the party card, and the modal it opens. */
export function HowItWorks() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div {...stylex.props(styles.about)}>
        <HowItWorksLink onPress={() => setOpen(true)} />
      </div>
      <HowItWorksModal isOpen={open} onOpenChange={setOpen} />
    </>
  );
}

const styles = stylex.create({
  about: {
    display: 'flex',
    justifyContent: 'center',
    // The link's 44px touch area is taller than it looks; pull it up so the visible text sits 8px under the card.
    marginTop: `calc(${spacing.xs} - 14px)`,
    marginBottom: '-14px',
  },
});
