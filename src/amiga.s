.text
.globl expand
expand:
 movem.l %d2-%d4/%a2-%a3,-(%sp)
 movea.l 24(%sp),%a0
 movea.l 28(%sp),%a2
 lea atlas,%a1
 moveq #13,%d2
 tst.w 32(%sp)
 beq 1f
 lea 560(%a0),%a0
 lea 8960(%a2),%a2
 moveq #35,%d2
1:
 moveq #19,%d3
2:
 move.w (%a0)+,%d0
 lea (%a1,%d0.w),%a3
 .set off,0
 .rept 16
 move.w (%a3)+,off(%a2)
 .set off,off+40
 .endr
 addq.l #2,%a2
 dbra %d3,2b
 lea 600(%a2),%a2
 dbra %d2,1b
 movem.l (%sp)+,%d2-%d4/%a2-%a3
 rts
.section .rodata
.balign 4
.globl maps
maps: .incbin "maps.bin"
atlas: .incbin "atlas.bin"
.globl stamp
stamp: .incbin "stamp.bin"
.globl hero
hero: .incbin "hero.bin"
.text
.globl drawHero
drawHero:
 movea.l 4(%sp),%a0
 movea.l 8(%sp),%a1
 movem.l %d2-%d4,-(%sp)
 moveq #36,%d4
1:
 movem.l (%a0)+,%d0-%d2
 .set offset,0
 .rept 4
 .irp mask,%d0,%d1,%d2
 move.l offset(%a1),%d3
 and.l \mask,%d3
 or.l (%a0)+,%d3
 move.l %d3,offset(%a1)
 .set offset,offset+4
 .endr
 .set offset,offset+28
 .endr
 lea 160(%a1),%a1
 dbra %d4,1b
 movem.l (%sp)+,%d2-%d4
 rts

.section .rodata
.globl banks
banks: .incbin "inlet.bin"
