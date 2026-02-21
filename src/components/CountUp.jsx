import { useState, useEffect } from 'react';

const CountUp = ({ end, duration = 2000, suffix = "" }) => {
    const [count, setCount] = useState(0);

    useEffect(() => {
        let startTime = null;
        let animationFrame;

        const step = (timestamp) => {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / duration, 1);

            // Easing function (easeOutExpo)
            const easeOut = (x) => 1 - Math.pow(2, -10 * x);

            if (progress === 1) {
                setCount(end);
            } else {
                setCount(Math.floor(easeOut(progress) * end));
                animationFrame = window.requestAnimationFrame(step);
            }
        };

        if (end > 0) {
            animationFrame = window.requestAnimationFrame(step);
        }

        return () => window.cancelAnimationFrame(animationFrame);
    }, [end, duration]);

    return <span>{count}{suffix}</span>;
};

export default CountUp;
