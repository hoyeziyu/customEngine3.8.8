module.exports = (api) => {
    const isTest = api.env('test');
    api.cache.using(() => process.env.NODE_ENV);
    const presetEnvOptions = {
        targets: { node: 'current', },
        loose: true,
    };
    if (!isTest) {
        presetEnvOptions.modules = false;
    }
    return {
        presets: [
            [require('@babel/preset-env'), presetEnvOptions],
            [require('@cocos/babel-preset-cc'), {
                allowDeclareFields: true,
            }],
        ],
    };
};
