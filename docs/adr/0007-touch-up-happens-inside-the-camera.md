# 7. Touch-up happens inside the camera

`touchUp(camera)` returns another `Camera`. Its stream and its stills are both filtered, so the
preview, the partner's screen and the print always agree, and no other module knows the filter exists.

The filter smooths areas of low contrast, compared with their own brightness. It does not search for
skin by colour, because such searches fail on some skin tones.

It never changes the shape of a face or the colour of skin. Those edits show someone a face that is
not theirs, and a strip is a keepsake of two real people. It is off until someone asks for it.

Devices without WebGL 2, half-float textures or canvas streams are not offered it, or go back to the
plain camera if it fails.
