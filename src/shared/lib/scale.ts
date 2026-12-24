/**
 * 좁은 화면에서 앱을 줄인 비율(global.css의 --scale, 400px 이상이면 1). 포인터 좌표, getBoundingClientRect, innerHeight는
 * 화면 px이라 앱 안의 길이(offsetWidth, scrollTop, transform)와 섞어 쓰려면 이 값으로 나눈다
 */
export const appScale = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--scale')) || 1;
