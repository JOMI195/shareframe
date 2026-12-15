import React, { useState } from 'react';
import { Box, Button, Card, CardContent, Container, Typography } from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import { useAppDispatch } from '@/store';
import { downloadManual } from '@/services/manual';
import Contact from '@/main/contact/contact';

const Help: React.FC = () => {
    const dispatch = useAppDispatch();
    const [loading, setLoading] = useState(false);

    const handleDownload = async () => {
        setLoading(true);
        await dispatch(downloadManual());
        setLoading(false);
    };

    return (
        <Container maxWidth="md" disableGutters>
            <Typography variant="h4" component="h1" gutterBottom>
                Hilfe
            </Typography>
            <Card elevation={1} sx={{ mt: 2 }}>
                <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <Typography variant="h6" component="h2">
                        Gebrauchsanweisung
                    </Typography>
                    <Typography color="text.secondary">
                        Erklärt Schritt für Schritt die Website und die Einstellungen des Bilderrahmens: Fotos senden,
                        Freunde hinzufügen, Diashow, Nachtmodus, WLAN und was das Display zeigt.
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <Button
                            variant="contained"
                            startIcon={<DownloadIcon />}
                            onClick={() => void handleDownload()}
                            loading={loading}
                        >
                            Anleitung als PDF herunterladen
                        </Button>
                    </Box>
                </CardContent>
            </Card>
            <Box sx={{ mt: 4 }}>
                <Contact />
            </Box>
        </Container>
    );
};

export default Help;
