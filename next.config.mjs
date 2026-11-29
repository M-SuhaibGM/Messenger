/** @type {import('next').NextConfig} */
const nextConfig = {
    images: {
        remotePatterns: [
            // Uploaded chat images / profile pictures
            { protocol: "https", hostname: "res.cloudinary.com" },
            // Google profile pictures
            { protocol: "https", hostname: "lh3.googleusercontent.com" },
        ]
    },
    // Private, logged-in areas must never be indexed.
    async headers() {
        const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
        return [
            { source: "/conversations/:path*", headers: noindex },
            { source: "/users/:path*", headers: noindex },
            { source: "/profile/:path*", headers: noindex },
        ]
    },
};

export default nextConfig;
