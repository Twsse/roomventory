// Draws the app icon, Android adaptive icon layers, splash image and favicon with Core Graphics.
// macOS only. Usage: swift scripts/generate-icons.swift assets/images
import AppKit

let out = CommandLine.arguments[1]

func rgb(_ hex: UInt32, _ alpha: CGFloat = 1) -> CGColor {
  CGColor(srgbRed: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255,
          blue: CGFloat(hex & 0xFF) / 255, alpha: alpha)
}
let cream = rgb(0xFDF3E9), gold = rgb(0xF4C35A), seam = rgb(0xB4442A)
let gradTop = rgb(0xD4653F), gradBottom = rgb(0xB4442A)

/// A canvas `size` px square with y pointing down, like SVG, in a 1024-unit coordinate system.
func render(_ name: String, size: Int, draw: (CGContext) -> Void) {
  let ctx = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0,
                      space: CGColorSpace(name: CGColorSpace.sRGB)!,
                      bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  ctx.translateBy(x: 0, y: CGFloat(size))
  ctx.scaleBy(x: CGFloat(size) / 1024, y: -CGFloat(size) / 1024)
  draw(ctx)
  let rep = NSBitmapImageRep(cgImage: ctx.makeImage()!)
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "\(out)/\(name).png"))
}

func background(_ ctx: CGContext) {
  let gradient = CGGradient(colorsSpace: nil, colors: [gradTop, gradBottom] as CFArray, locations: [0, 1])!
  ctx.drawLinearGradient(gradient, start: .zero, end: CGPoint(x: 1024, y: 1024), options: [.drawsBeforeStartLocation, .drawsAfterEndLocation])
}

/// The floor plan in a 100x100 room, scaled to `size` units and centred in the canvas.
func plan(_ ctx: CGContext, size: CGFloat, color: CGColor = cream, accent: CGColor = gold, seams: Bool = true) {
  ctx.saveGState()
  ctx.translateBy(x: 512 - size / 2, y: 512 - size / 2)
  ctx.scaleBy(x: size / 100, y: size / 100)
  ctx.setStrokeColor(color)
  ctx.setFillColor(color)
  // Walls, with the door opening on the bottom wall.
  ctx.setLineWidth(7)
  ctx.setLineJoin(.miter)
  ctx.move(to: CGPoint(x: 20, y: 100)); ctx.addLine(to: CGPoint(x: 0, y: 100)); ctx.addLine(to: CGPoint(x: 0, y: 0))
  ctx.addLine(to: CGPoint(x: 100, y: 0)); ctx.addLine(to: CGPoint(x: 100, y: 100)); ctx.addLine(to: CGPoint(x: 48, y: 100))
  ctx.strokePath()
  // Door leaf and its dashed swing.
  ctx.setLineWidth(3); ctx.setLineCap(.round)
  ctx.move(to: CGPoint(x: 20, y: 100)); ctx.addLine(to: CGPoint(x: 20, y: 72)); ctx.strokePath()
  ctx.setLineCap(.butt); ctx.setLineWidth(2.5); ctx.setLineDash(phase: 0, lengths: [4, 3])
  ctx.setAlpha(0.8)
  ctx.addArc(center: CGPoint(x: 20, y: 100), radius: 28, startAngle: -.pi / 2, endAngle: 0, clockwise: false)
  ctx.strokePath()
  ctx.setAlpha(1); ctx.setLineDash(phase: 0, lengths: [])
  // Sofa against the top wall, with its backrest and cushion seams.
  ctx.addPath(CGPath(roundedRect: CGRect(x: 14, y: 11, width: 46, height: 20), cornerWidth: 4, cornerHeight: 4, transform: nil))
  ctx.fillPath()
  if seams {
    ctx.setFillColor(seam.copy(alpha: 0.18)!)
    ctx.addPath(CGPath(roundedRect: CGRect(x: 14, y: 11, width: 46, height: 6), cornerWidth: 3, cornerHeight: 3, transform: nil))
    ctx.fillPath()
    ctx.setStrokeColor(seam.copy(alpha: 0.35)!); ctx.setLineWidth(1.6)
    for x in [29.3, 44.7] { ctx.move(to: CGPoint(x: x, y: 17)); ctx.addLine(to: CGPoint(x: x, y: 31)) }
    ctx.strokePath()
  }
  // Round table.
  ctx.setFillColor(accent)
  ctx.fillEllipse(in: CGRect(x: 56, y: 50, width: 28, height: 28))
  ctx.restoreGState()
}

func rounded(_ ctx: CGContext, plan planSize: CGFloat) {
  ctx.addPath(CGPath(roundedRect: CGRect(x: 0, y: 0, width: 1024, height: 1024), cornerWidth: 230, cornerHeight: 230, transform: nil))
  ctx.clip()
  background(ctx)
  plan(ctx, size: planSize)
}

// App icon (iOS and stores): a full square; the system rounds the corners. No transparency.
render("icon", size: 1024) { background($0); plan($0, size: 560) }
// Android adaptive icon: background layer, and the plan within the central 66% safe zone.
render("android-icon-background", size: 512) { background($0) }
render("android-icon-foreground", size: 512) { plan($0, size: 430) }
render("android-icon-monochrome", size: 432) { plan($0, size: 430, color: rgb(0xFFFFFF), accent: rgb(0xFFFFFF), seams: false) }
// Splash and favicon: the icon with its own rounded corners on a transparent background.
render("splash-icon", size: 512) { rounded($0, plan: 600) }
render("favicon", size: 196) { rounded($0, plan: 600) }
print("ok")
