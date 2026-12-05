import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ARViewer from '../components/ARViewer';
import { getMuseumArtifacts, resolveMediaUrl } from '../services/api';

const VirtualMuseumPage = () => {
    const [artifacts, setArtifacts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchMuseumArtifacts = async () => {
            try {
                const response = await getMuseumArtifacts();
                setArtifacts(response.data || []);
            } catch (err) {
                console.error('Error fetching museum artifacts:', err);
                setError('Failed to load museum artifacts');
            } finally {
                setLoading(false);
            }
        };

        fetchMuseumArtifacts();
    }, []);

    return (
        <div className="min-h-screen py-12" style={{ backgroundColor: 'var(--bg-primary)' }}>
            <div className="container mx-auto px-4">
                {/* Page Header */}
                <div className="text-center mb-12">
                    <h1
                        className="text-4xl md:text-6xl font-bold mb-4 flex items-center justify-center gap-3 flex-wrap"
                        style={{ color: 'var(--text-primary)' }}
                    >
                        <span>🏛️</span>
                        <span>The Virtual Museum</span>
                        <span>🏺</span>
                    </h1>
                    <p className="text-lg md:text-xl max-w-2xl mx-auto leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        Experience Ancient Egyptian History in Your Space
                    </p>
                    <div
                        className="mt-4 inline-block px-6 py-3 rounded-full border"
                        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                    >
                        <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                            📱 View artifacts in 3D and place them in your real environment using AR
                        </p>
                    </div>
                </div>

                {/* Loading State */}
                {loading && (
                    <div className="text-center py-12">
                        <div
                            className="animate-spin rounded-full h-14 w-14 border-4 border-t-transparent mx-auto"
                            style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
                        />
                        <p className="mt-4 font-semibold" style={{ color: 'var(--text-primary)' }}>
                            Loading Museum Artifacts...
                        </p>
                    </div>
                )}

                {/* Error State */}
                {error && (
                    <div className="text-center py-12">
                        <p className="font-semibold" style={{ color: 'var(--terracotta)' }}>{error}</p>
                        <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
                            Please check that the backend server is running.
                        </p>
                    </div>
                )}

                {/* Museum Artifacts Gallery */}
                {!loading && !error && artifacts.length > 0 && (
                    <div className="space-y-16">
                        {artifacts.map((artifact) => {
                            const posterImage = artifact.display_image ? resolveMediaUrl(artifact.display_image) : null;
                            const modelUrl = artifact.model_3d_file ? resolveMediaUrl(artifact.model_3d_file) : '/models/god_osiris.glb';
                            const locationName = artifact.related_attraction_name || 'New Valley Museum';

                            return (
                                <div key={artifact.id} className="max-w-6xl mx-auto">
                                    <ARViewer
                                        modelSrc={modelUrl}
                                        posterSrc={posterImage}
                                        alt={artifact.name}
                                        title={artifact.name}
                                        description={artifact.description}
                                        showQROnDesktop={true}
                                    />

                                    {artifact.related_attraction && (
                                        <div
                                            className="mt-4 rounded-xl p-4 text-center border"
                                            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
                                        >
                                            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                                                📍 Displayed at:{' '}
                                                <Link
                                                    to={`/attractions/${artifact.related_attraction}`}
                                                    className="font-bold hover:underline"
                                                    style={{ color: 'var(--accent)' }}
                                                >
                                                    {locationName} →
                                                </Link>
                                            </p>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Empty State */}
                {!loading && !error && artifacts.length === 0 && (
                    <div className="max-w-4xl mx-auto text-center py-12">
                        <div className="text-8xl mb-6">🏺</div>
                        <h2 className="text-3xl font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
                            No Artifacts Yet
                        </h2>
                        <p className="mb-6" style={{ color: 'var(--text-secondary)' }}>
                            The museum collection is being prepared. Check back soon!
                        </p>
                    </div>
                )}

                {/* Educational Section */}
                {!loading && artifacts.length > 0 && (
                    <div
                        className="mt-16 max-w-4xl mx-auto rounded-2xl p-8 shadow-xl border"
                        style={{
                            background: 'linear-gradient(135deg, var(--bg-secondary), var(--bg-card))',
                            borderColor: 'var(--border-color)',
                        }}
                    >
                        <h2 className="text-2xl md:text-3xl font-bold mb-4 text-center" style={{ color: 'var(--text-primary)' }}>
                            About Ancient Egyptian Artifacts
                        </h2>
                        <div className="leading-relaxed space-y-4 text-sm md:text-base" style={{ color: 'var(--text-secondary)' }}>
                            <p>
                                The <strong style={{ color: 'var(--text-primary)' }}>New Valley Governorate</strong> is home to archaeological treasures
                                spanning Pharaonic, Greco-Roman, Coptic, and Islamic eras.
                            </p>
                            <p>
                                The oasis regions of <strong style={{ color: 'var(--accent)' }}>Kharga, Dakhla, Farafra, and Baris</strong> have yielded
                                remarkable statues, amulets, pottery, and inscribed monuments preserved in the New Valley Museum.
                            </p>
                            <p>
                                Through WebXR and 3D viewing technology, you can inspect these artifacts from every angle or preview them in your own room.
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default VirtualMuseumPage;
