import { redis } from "../../lib/redis.js";

// progressive login lockouts
// based on IP + Email + Pair of IP and Email

// IP address: How many failed login attempts came from this IP?
// Email: How many failed login attempts happened against this email?
// IP + Email combination: How many failed login attempts happened using this particular email from this particular IP?

export class LoginLockoutService {
    private FAILURE_WINDOW = 24 * 60 * 60;

    private getPairFailureKey(email: string, ip: string) {
        return `login_fail:pair:${ip}:${email}`;
    }

    private getEmailFailureKey(email: string) {
        return `login_fail:email:${email}`;
    }

    private getIpFailureKey(ip: string) {
        return `login_fail:ip:${ip}`;
    }

    private getPairLockKey(email: string, ip: string) {
        return `login_lock:pair:${ip}:${email}`;
    }

    private getEmailLockKey(email: string) {
        return `login_lock:email:${email}`;
    }

    private getIpLockKey(ip: string) {
        return `login_lock:ip:${ip}`;
    }

    // this is for pair (ip + email)
    private getLockDuration(attempts: number) {
        if (attempts >= 20) return 60 * 60; // 1 hour
        else if (attempts >= 15) return 30 * 60; // 30 mins 
        else if (attempts >= 10) return 15 * 60; // 15 mins
        else if (attempts >= 5) return 5 * 60; // 5 mins
        else return 0;
    }

    async checkLock(email: string, ip: string) {
        const lockKeys = [
            this.getPairLockKey(email, ip),
            this.getEmailLockKey(email),
            this.getIpLockKey(ip)
        ];

        const ttls = await Promise.all(lockKeys.map((key) => redis.ttl(key)));

        const maxttl = Math.max(0, ...ttls);

        return {
            locked: maxttl > 0,
            ttl: maxttl
        };
    }

    async recordFailure(email: string, ip: string) {
        const pairKey = this.getPairFailureKey(email, ip);
        const emailKey = this.getEmailFailureKey(email);
        const ipKey = this.getIpFailureKey(ip);

        const [
            pairAttempts,
            emailAttempts,
            ipAttempts
        ] = await Promise.all([
            redis.incr(pairKey),
            redis.incr(emailKey),
            redis.incr(ipKey)
        ]);

        // moving the failure counter window as well
        // means keep this failure counter for 24 hours, 
        // then automatically remove it if it has not been refreshed.
        await Promise.all([
            redis.expire(pairKey, this.FAILURE_WINDOW),
            redis.expire(emailKey, this.FAILURE_WINDOW),
            redis.expire(ipKey, this.FAILURE_WINDOW)
        ]);

        const pairLockDuration = this.getLockDuration(pairAttempts);
        const emailLockDuration = this.getLockDuration(emailAttempts);
        const ipLockDuration = this.getLockDuration(ipAttempts);

        const lockOperations: Promise<unknown>[] = [];

        if (pairLockDuration > 0) {
            lockOperations.push(
                redis.set(this.getPairLockKey(email, ip), "locked", "EX", pairLockDuration)
            );
        }

        if (emailLockDuration > 0) {
            lockOperations.push(
                redis.set(this.getEmailLockKey(email), "locked", "EX", emailLockDuration)
            );
        }

        if (ipLockDuration > 0) {
            lockOperations.push(
                redis.set(this.getIpLockKey(ip), "locked", "EX", ipLockDuration)
            );
        }

        await Promise.all(lockOperations);

        // console.table([pairAttempts,
        //     emailAttempts,
        //     ipAttempts,
        //     pairLockDuration,
        //     emailLockDuration,
        //     ipLockDuration])

        return {
            pairAttempts,
            emailAttempts,
            ipAttempts,
            pairLockDuration,
            emailLockDuration,
            ipLockDuration
        };
    }

    // Clear pair-specific failures after successful login
    async clearPairFailures(email: string, ip: string) {
        await redis.del(
            this.getPairFailureKey(email, ip),
            this.getPairLockKey(email, ip)
        );
    }

    // Clear all counters and locks for a specific email/IP combination
    async clearFailures(email: string, ip: string) {
        await redis.del(
            this.getPairFailureKey(email, ip),
            this.getEmailFailureKey(email),
            this.getIpFailureKey(ip),
            this.getPairLockKey(email, ip),
            this.getEmailLockKey(email),
            this.getIpLockKey(ip)
        );
    }
}

export const loginLockoutService = new LoginLockoutService();