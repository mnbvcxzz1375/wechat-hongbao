#!/usr/bin/env swift
// Extracts foreground hero subject(s) from any real photo (portrait, pet, anime, object)
// using macOS native Vision framework (VNGenerateForegroundInstanceMaskRequest) with soft alpha matting.
// Usage: swift vision-cutout.swift <inputPath> <outputPngPath>
import Foundation
import Vision
import CoreImage
import AppKit

guard CommandLine.arguments.count >= 3 else {
    fputs("Usage: swift vision-cutout.swift <input> <output.png>\n", stderr)
    exit(1)
}

let inputURL = URL(fileURLWithPath: CommandLine.arguments[1])
let outputURL = URL(fileURLWithPath: CommandLine.arguments[2])

guard let ciInput = CIImage(contentsOf: inputURL) else {
    fputs("Failed to load image: \(inputURL.path)\n", stderr)
    exit(1)
}

let handler = VNImageRequestHandler(ciImage: ciInput, options: [:])
let request = VNGenerateForegroundInstanceMaskRequest()

do {
    try handler.perform([request])
    guard let result = request.results?.first else {
        fputs("No foreground subject detected.\n", stderr)
        exit(2)
    }
    let allInstances = result.allInstances
    guard !allInstances.isEmpty else {
        fputs("Empty foreground instance mask.\n", stderr)
        exit(2)
    }
    let maskedBuffer = try result.generateMaskedImage(
        ofInstances: allInstances,
        from: handler,
        croppedToInstancesExtent: false
    )
    let maskedCI = CIImage(cvPixelBuffer: maskedBuffer)
    let context = CIContext(options: [.workingColorSpace: CGColorSpace(name: CGColorSpace.sRGB)!])
    guard let cgImage = context.createCGImage(maskedCI, from: maskedCI.extent) else {
        fputs("Failed to render CGImage.\n", stderr)
        exit(3)
    }
    let rep = NSBitmapImageRep(cgImage: cgImage)
    guard let pngData = rep.representation(using: .png, properties: [:]) else {
        fputs("Failed to encode PNG.\n", stderr)
        exit(4)
    }
    try pngData.write(to: outputURL)
    print("VISION_OK \(cgImage.width)x\(cgImage.height) instances=\(allInstances.count) -> \(outputURL.path)")
} catch {
    fputs("Vision error: \(error)\n", stderr)
    exit(5)
}
