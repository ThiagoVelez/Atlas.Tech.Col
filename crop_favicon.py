from PIL import Image

def crop_transparent(image_path, output_path):
    img = Image.open(image_path).convert("RGBA")
    bbox = img.getbbox()
    if bbox:
        cropped = img.crop(bbox)
        # Make it square by adding minimal transparent padding so it doesn't get distorted
        width, height = cropped.size
        size = max(width, height)
        # Create new square image with transparent background
        square_img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
        # Paste cropped image into center of square
        paste_x = (size - width) // 2
        paste_y = (size - height) // 2
        square_img.paste(cropped, (paste_x, paste_y))
        
        # Resize to typical favicon sizes (e.g. 64x64) for best quality
        square_img = square_img.resize((128, 128), Image.Resampling.LANCZOS)
        square_img.save(output_path)
        print(f"Cropped and saved to {output_path}")
    else:
        print("Image is completely transparent!")

crop_transparent("public/LogoAC.png", "public/favicon-cropped.png")
