import './PreviewNotice.css'

// UI previews (branch feature/ui-previews): screens built from the old app's
// screenshots with sample rows and no functionality yet, as a reference for
// implementing them later. Every preview screen shows this notice, and its
// buttons report PREVIEW_MESSAGE instead of doing something.

/** What a preview screen's buttons show instead of working. */
export const PREVIEW_MESSAGE = 'Još nije urađeno.'

/** The "preview only" label; put it right under the screen header. */
export function PreviewNotice() {
  return (
    <p className="preview-notice" role="note">
      Prikaz – bez funkcija
    </p>
  )
}
