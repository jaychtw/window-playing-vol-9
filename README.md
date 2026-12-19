# Window Playing · Vol. IX — Caldera

Caldera rocks!

An original volcanic kaiju towers over a miniature city. Pose all 27 articulated parts, freeze a tail sweep in midair, or photograph a magma burst as the buildings fall. The city rebuilds itself after every attack.

[Download the standalone game](https://raw.githubusercontent.com/jaychtw/window-playing-vol-9/main/Window-Playing-IX.html) · [Open the Blender project](Caldera.blend)

Save the HTML file and open it in a WebGL-capable browser. The figure, sounds, fonts and city run offline. Select **繁** for Traditional Chinese.

支援繁體中文、觸控操作與關節拖曳。按下「定格」暫停動作，旋轉視角，再按相機按鈕拍照。

![Caldera unleashes a magma burst over the miniature city, captured with the in-game camera](previews/Magma-Burst.png)

## Play

- Drag a joint on the figure to pose it. Drag the background to orbit. Select Edit pose for fine adjustments or to reset the joints.
- Pinch to zoom or move two fingers together to pan. With a mouse, scroll to zoom and use Shift-drag or right-drag to pan.
- Press 1 through 4 for Roar, Ground slam, Tail sweep or Magma burst. Freeze holds a frame for inspection. You can orbit, change the lights or take a photo during a freeze. The short sound effects finish playing.
- Press P for the pose panel, R to reset the camera, F to hide the controls and Escape to return. Arrow keys orbit. Plus and minus control zoom.
- The camera button saves the current scene as a PNG. Use the sun button for the night scene. Select 繁 to switch to Traditional Chinese.

## Edit

Caldera.blend was saved in Blender 4.3.2. The creature consists of 27 rigid mesh objects. Select a part and rotate it around its object origin. The ten tail links inherit motion down the chain. The scene includes a camera, lighting, vertex colors and heat data. The sky, city, actions and interactive effects run in the browser player. Free posing uses angular limits and permits overlaps.

The common geometry source is source/sculpt.py. It generates source/joints.json, which both the browser build and the Blender importer consume. Blender edits are independent of the browser build. Regenerating the Blender file overwrites changes, so keep your own edits under a different filename.

Run these commands from the repository root to regenerate the figure and player. Only the first step needs NumPy installed in your system Python. The middle step is optional if you only need the player.

```sh
python3 source/sculpt.py
blender --background --python source/blender_import.py
python3 source/build.py
```

The renderer and stage are in source/game.js. Pose limits, action timing, input and sound are in source/motion.js. The page shell and responsive controls are in source/index.html and source/hud.html. Three.js r160 and font license notices are included in source and the generated HTML.
