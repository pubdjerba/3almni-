import React, { useEffect, useState } from 'react';
import ReaderFeature from '../features/reader/Reader';
import { useAuth } from '../context/AuthContext';
import { userService } from '../features/users/userService';

const Reader: React.FC = () => {
    const { user } = useAuth();
    const [startTime, setStartTime] = useState<number>(0);

    useEffect(() => {
        setStartTime(Date.now());

        return () => {
            if (user && startTime > 0) {
                const durationMs = Date.now() - startTime;
                const durationMin = Math.ceil(durationMs / 60000);
                if (durationMin > 0) {
                    userService.updateStudyTime(user.uid, durationMin);
                }
            }
        };
    }, [user]);

    return <ReaderFeature />;
};

export default Reader;
