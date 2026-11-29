/** @type {import('next').NextConfig} */
const nextConfig = {
    images: {
        remotePatterns: [
            // Uploaded chat images / profile pictures
            { protocol: "https", hostname: "res.cloudinary.com" },
            // Google profile pictures
            { protocol: "https", hostname: "lh3.googleusercontent.com" },
        ]
    }
};

export default nextConfig;
