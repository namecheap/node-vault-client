import sinon from 'sinon';
import { expect } from 'chai';
import lt from '../src/longTimeout.js';

describe('longTimeout', function () {
    let clock;

    beforeEach(function () {
        clock = sinon.useFakeTimers();
    });

    afterEach(function () {
        clock.restore();
    });

    it('fires once after a delay within the Node.js limit', function () {
        const listener = sinon.spy();
        lt.setTimeout(listener, 1000);
        clock.tick(999);
        expect(listener.called).to.equal(false);
        clock.tick(1);
        expect(listener.calledOnce).to.equal(true);
        clock.tick(10000);
        expect(listener.calledOnce).to.equal(true);
    });

    it('waits out a delay longer than 2^31-1 ms instead of firing early', function () {
        const listener = sinon.spy();
        const delay = 2 * lt.MAX_DELAY + 5000; // ~49.7 days
        lt.setTimeout(listener, delay);
        clock.tick(lt.MAX_DELAY);
        expect(listener.called).to.equal(false);
        clock.tick(lt.MAX_DELAY);
        expect(listener.called).to.equal(false);
        clock.tick(4999);
        expect(listener.called).to.equal(false);
        clock.tick(1);
        expect(listener.calledOnce).to.equal(true);
    });

    it('fires a delay of exactly MAX_DELAY in one step', function () {
        const listener = sinon.spy();
        lt.setTimeout(listener, lt.MAX_DELAY);
        clock.tick(lt.MAX_DELAY);
        expect(listener.calledOnce).to.equal(true);
    });

    it('clearTimeout() cancels a pending timer, also between steps of a long delay', function () {
        const short = sinon.spy();
        const long = sinon.spy();
        lt.clearTimeout(lt.setTimeout(short, 1000));
        const timer = lt.setTimeout(long, 3 * lt.MAX_DELAY);
        clock.tick(lt.MAX_DELAY + 1);
        lt.clearTimeout(timer);
        clock.tick(3 * lt.MAX_DELAY);
        expect(short.called).to.equal(false);
        expect(long.called).to.equal(false);
        expect(clock.countTimers()).to.equal(0);
    });

    it('clearTimeout() ignores a missing or already cleared timer', function () {
        const timer = lt.setTimeout(() => {}, 10);
        lt.clearTimeout(timer);
        expect(() => lt.clearTimeout(timer)).to.not.throw();
        expect(() => lt.clearTimeout(null)).to.not.throw();
        expect(() => lt.clearTimeout(undefined)).to.not.throw();
    });

    it('treats a negative or non-finite delay as 0', function () {
        const listener = sinon.spy();
        lt.setTimeout(listener, -5);
        lt.setTimeout(listener, NaN);
        clock.tick(0);
        expect(listener.callCount).to.equal(2);
    });
});
