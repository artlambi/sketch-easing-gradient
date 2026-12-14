/* globals NSApp, NSNotificationCenter, NSDictionary, NSSelectorFromString */
import ObjCClass from 'cocoascript-class'

let ObserverClass

// Close the editor when you click elsewhere in Sketch, but keep it open while
// you're in another app.
//
// macOS tells Sketch it's about to become inactive before the editor loses
// focus, so a blur that follows that notice means you switched apps, and a
// blur without it means you clicked somewhere else in Sketch. When Sketch is
// active again and the editor didn't get focus back (you clicked a document
// window rather than using Cmd-Tab), close it so it can't edit a layer you
// have moved on from.
export default function closeOnBlur(browserWindow) {
  let leavingSketch = false

  const closeUnlessFocused = () => {
    if (!browserWindow.isDestroyed() && !browserWindow.isFocused()) {
      browserWindow.close()
    }
  }

  if (!ObserverClass) {
    ObserverClass = ObjCClass({
      classname: 'EasingGradientAppObserver',
      handlers: null,
      'appWillResignActive:': function() {
        this.handlers.willResignActive()
      },
      'appDidBecomeActive:': function() {
        this.handlers.didBecomeActive()
      },
    })
  }

  const observer = ObserverClass.new()
  observer.handlers = NSDictionary.dictionaryWithDictionary({
    willResignActive: () => {
      leavingSketch = true
    },
    didBecomeActive: () => {
      // Only after you left Sketch while the editor was open, not when
      // opening the editor is what brought Sketch to the front
      if (!leavingSketch) return
      leavingSketch = false
      // Let macOS give focus back to whichever window gets it first
      setTimeout(closeUnlessFocused, 0)
    },
  })

  const center = NSNotificationCenter.defaultCenter()
  center.addObserver_selector_name_object(
    observer,
    NSSelectorFromString('appWillResignActive:'),
    'NSApplicationWillResignActiveNotification',
    NSApp
  )
  center.addObserver_selector_name_object(
    observer,
    NSSelectorFromString('appDidBecomeActive:'),
    'NSApplicationDidBecomeActiveNotification',
    NSApp
  )

  browserWindow.on('blur', () => {
    if (leavingSketch || !NSApp.isActive()) return
    closeUnlessFocused()
  })

  // Stop observing before the window's own 'closed' handler ends the
  // plugin's script context, or macOS would call into a dead context.
  browserWindow.prependListener('closed', () => {
    center.removeObserver(observer)
  })
}
