#![no_std]
#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! { loop {} }
static mut OUT: [f32; 3] = [0.; 3];
#[no_mangle]
pub extern "C" fn project(x:f32,y:f32,z:f32,w:f32, cw:f32,sw:f32, cy:f32,sy:f32, cp:f32,sp:f32) -> *const f32 {
    // Rotate x–æ in 4-space; perspective from æ before applying view yaw/pitch.
    let x4=x*cw-w*sw;
    let w4=x*sw+w*cw;
    let f4=4.4/(4.4-w4);
    let x3=x4*f4; let y3=y*f4; let z3=z*f4;
    let mx=x3*cy-z3*sy; let zn=x3*sy+z3*cy;
    let my=y3*cp-zn*sp;
    let mz=y3*sp+zn*cp;
    let f3=5.5/(5.5-mz);
    unsafe { let out=core::ptr::addr_of_mut!(OUT); *out=[mx*f3,my*f3,mz]; out.cast::<f32>() }
}
